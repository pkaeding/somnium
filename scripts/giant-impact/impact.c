/*
 * A small giant-impact simulation: smoothed-particle hydrodynamics with self-gravity.
 * Two bodies of iron and rock (Tillotson equation of state) meet on a parabolic path.
 *   gcc -O3 -march=native -ffast-math -fopenmp impact.c -o impact -lm
 *   ./impact <particles> <hours> <out.bin> [sin of impact angle] [impactor mass, Earths]
 * Units: Earth radius, Earth mass, G = 1. Time unit 806.8 s.
 */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define RE 6.371e6
#define ME 5.972e24
#define TU 806.8
#define VU 7909.7
static const double EU = VU * VU, RHOU = ME / (RE * RE * RE), PU = ME / (RE * RE * RE) * VU * VU;
typedef struct { double rho0, a, b, u0, A, B, al, be, uiv, ucv; } Mat;
/* SI. Basalt from Benz and Asphaug 1999 (checked). Iron after Melosh 1989 (from memory, not checked). */
static const Mat MAT[2] = {
  { 2700, 0.5, 1.5, 4.87e8, 2.67e10, 2.67e10, 5, 5, 4.72e6, 1.82e7 },
  { 7800, 0.5, 1.5, 9.5e6, 1.279e11, 1.05e11, 5, 5, 2.4e6, 8.67e6 } };
static double tillotson(int m, double r, double u) {
  const Mat *q = &MAT[m];
  double e = r / q->rho0, mu = e - 1, w = u / (q->u0 * e * e) + 1;
  double pc = (q->a + q->b / w) * r * u + q->A * mu + (e >= 1 ? q->B * mu * mu : 0);
  if (e >= 1 || u <= q->uiv) return pc;
  double x = 1 / e - 1;
  double pe = q->a * r * u + (q->b * r * u / w + q->A * mu * exp(-q->be * x)) * exp(-q->al * x * x);
  if (u >= q->ucv) return pe;
  return ((u - q->uiv) * pe + (q->ucv - u) * pc) / (q->ucv - q->uiv);
}
static void eos(int m, double rho, double u, double *P, double *c) {
  double r = rho * RHOU, e = u * EU, p = tillotson(m, r, e), d = r * 1e-3, de = e * 1e-3 + 1;
  double c2 = (tillotson(m, r + d, e) - p) / d + fmax(p, 0) / (r * r) * (tillotson(m, r, e + de) - p) / de;
  double floor2 = 0.05 * MAT[m].A / MAT[m].rho0;
  *P = fmax(p, 0) / PU; /* no strength in tension: melted rock comes apart */
  *c = sqrt(fmax(c2, floor2)) / VU;
}
static int n;
static double *x, *v, *a, *u, *du, *rho, *P, *cs, *h, *vmax_, *m_;
static int *mat, *from;
static float *gx, *gy, *gz, *gm;
static double HMAX;
static inline double W(double r, double hh) { double q = r / hh, s = 1 / (M_PI * hh * hh * hh); return q < 1 ? s * (1 - 1.5 * q * q + 0.75 * q * q * q) : q < 2 ? s * 0.25 * (2 - q) * (2 - q) * (2 - q) : 0; }
static inline double dW(double r, double hh) { double q = r / hh, s = 1 / (M_PI * hh * hh * hh * hh); return q < 1 ? s * (-3 * q + 2.25 * q * q) : q < 2 ? -s * 0.75 * (2 - q) * (2 - q) : 0; }
/* neighbours by hashed grid of cell 2*HCELL */
static int *head, *next_, HN; static double cell;
static inline int hash3(int i, int j, int k) { return ((unsigned)(i * 73856093) ^ (unsigned)(j * 19349663) ^ (unsigned)(k * 83492791)) % HN; }
static void grid(void) {
  double hm = 0; for (int i = 0; i < n; i++) hm = fmax(hm, h[i]);
  cell = 2 * hm; for (int i = 0; i < HN; i++) head[i] = -1;
  for (int i = 0; i < n; i++) { int k = hash3(floor(x[3*i]/cell), floor(x[3*i+1]/cell), floor(x[3*i+2]/cell)); next_[i] = head[k]; head[k] = i; }
}
#define EACH(i, j, ...) { int ci[3]; for (int q = 0; q < 3; q++) ci[q] = floor(x[3*i+q]/cell); int seen[27], ns = 0; \
  for (int aa = -1; aa < 2; aa++) for (int bb = -1; bb < 2; bb++) for (int cc = -1; cc < 2; cc++) { int k = hash3(ci[0]+aa, ci[1]+bb, ci[2]+cc), dup = 0; \
    for (int s = 0; s < ns; s++) if (seen[s] == k) dup = 1; if (dup) continue; seen[ns++] = k; for (int j = head[k]; j >= 0; j = next_[j]) { __VA_ARGS__ } } }
static void forces(void) {
  grid();
  #pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < n; i++) {
    for (int it = 0; it < 2; it++) {
      double r = 0;
      EACH(i, j, { double d0 = x[3*i]-x[3*j], d1 = x[3*i+1]-x[3*j+1], d2 = x[3*i+2]-x[3*j+2], d = d0*d0+d1*d1+d2*d2; if (d < 4*h[i]*h[i]) r += m_[j] * W(sqrt(d), h[i]); })
      rho[i] = r;
      if (it == 0) { double nh = 1.3 * cbrt(m_[i] / r); h[i] = fmin(cell / 2, fmin(HMAX, 0.5 * (h[i] + nh))); }
    }
    eos(mat[i], rho[i], u[i], &P[i], &cs[i]);
  }
  for (int i = 0; i < n; i++) { gx[i] = x[3*i]; gy[i] = x[3*i+1]; gz[i] = x[3*i+2]; gm[i] = m_[i]; }
  #pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < n; i++) {
    float ax = 0, ay = 0, az = 0, xi = gx[i], yi = gy[i], zi = gz[i];
    #pragma omp simd reduction(+:ax,ay,az)
    for (int j = 0; j < n; j++) { float d0 = gx[j]-xi, d1 = gy[j]-yi, d2 = gz[j]-zi, r2 = d0*d0+d1*d1+d2*d2+0.0025f, s = 1.0f / sqrtf(r2), f = gm[j]*s*s*s; ax += f*d0; ay += f*d1; az += f*d2; }
    double A0 = ax, A1 = ay, A2 = az, e = 0, vm = cs[i];
    double pi = P[i] / (rho[i] * rho[i]);
    EACH(i, j, { if (j == i) continue; double d[3] = { x[3*i]-x[3*j], x[3*i+1]-x[3*j+1], x[3*i+2]-x[3*j+2] }; double r2 = d[0]*d[0]+d[1]*d[1]+d[2]*d[2], hm = 0.5*(h[i]+h[j]); if (r2 >= 4*hm*hm || r2 == 0) continue;
      double r = sqrt(r2), g = dW(r, hm) / r, w[3] = { v[3*i]-v[3*j], v[3*i+1]-v[3*j+1], v[3*i+2]-v[3*j+2] }, vr = w[0]*d[0]+w[1]*d[1]+w[2]*d[2], visc = 0;
      if (vr < 0) { double mu = hm*vr/(r2+0.01*hm*hm), c = 0.5*(cs[i]+cs[j]), rb = 0.5*(rho[i]+rho[j]); visc = (-1.5*c*mu + 3*mu*mu)/rb; vm = fmax(vm, c - 2*mu); }
      double f = m_[j]*(pi + P[j]/(rho[j]*rho[j]) + visc)*g; A0 -= f*d[0]; A1 -= f*d[1]; A2 -= f*d[2]; e += 0.5*f*vr; })
    a[3*i] = A0; a[3*i+1] = A1; a[3*i+2] = A2; du[i] = e; vmax_[i] = vm;
  }
}
static double step_(void) { double t = 1e9; for (int i = 0; i < n; i++) { double aa = sqrt(a[3*i]*a[3*i]+a[3*i+1]*a[3*i+1]+a[3*i+2]*a[3*i+2]); t = fmin(t, fmin(0.3*h[i]/vmax_[i], 0.3*sqrt(h[i]/(aa+1e-9)))); } return t; }
/* iron core (30%) and rock mantle in even shells, about right in density; relaxing does the rest */
static void ball(int s, int c, double M, double mp, int who) {
  int nc = c * 0.3; double r0 = 0;
  double dm = pow(M, 0.3); /* bigger bodies are squeezed more */
  double rc = (11000 * (0.65 + 0.35 * dm)) / RHOU, rm = (4400 * (0.7 + 0.3 * dm)) / RHOU;
  for (int i = 0; i < c; ) {
    double rr = i < nc ? rc : rm, sp = cbrt(mp / rr), r1 = r0 + sp; int k = 4 * M_PI / 3 * (r1*r1*r1 - r0*r0*r0) * rr / mp + 0.5; if (k < 1) k = 1;
    int lim = i < nc ? nc : c; if (i + k > lim) k = lim - i;
    double r = i == 0 ? 0.4 * sp : 0.5 * (r0 + r1), tw = drand48() * 6.28, t1 = drand48() * 3;
    for (int q = 0; q < k; q++, i++) { double z = 1 - 2 * (q + 0.5) / k, s1 = sqrt(1 - z*z), ph = q * 2.399963 + tw; double p[3] = { r*s1*cos(ph), r*s1*sin(ph)*cos(t1) - r*z*sin(t1), r*s1*sin(ph)*sin(t1) + r*z*cos(t1) }; int g = s + i; for (int e = 0; e < 3; e++) { x[3*g+e] = p[e]; v[3*g+e] = 0; } mat[g] = i < nc; from[g] = who; m_[g] = mp; u[g] = (i < nc ? 2e6 : 1.5e6) / EU; h[g] = 1.3 * sp; }
    r0 = r1;
  }
}
int main(int argc, char **argv) {
  int N = atoi(argv[1]); double hours = atof(argv[2]), sinb = argc > 4 ? atof(argv[4]) : 0.72, Mi = argc > 5 ? atof(argv[5]) : 0.13, Mt = 1.02 - Mi, mp = 1.02 / N;
  HMAX = 3.6 / cbrt(N); /* spray is spread no thinner than this */
  HN = 1 << 17; head = malloc(HN * sizeof(int)); next_ = malloc(N * sizeof(int));
  double **D[] = { &x, &v, &a }; for (int i = 0; i < 3; i++) *D[i] = calloc(3 * N, 8);
  double **S[] = { &u, &du, &rho, &P, &cs, &h, &vmax_, &m_ }; for (int i = 0; i < 8; i++) *S[i] = calloc(N, 8);
  float **F[] = { &gx, &gy, &gz, &gm }; for (int i = 0; i < 4; i++) *F[i] = calloc(N, 4);
  mat = calloc(N, 4); from = calloc(N, 4); srand48(7);
  int ni = N * Mi / 1.02 + 0.5, nt = N - ni; ball(0, nt, Mt, mp, 0); ball(nt, ni, Mi, mp, 1);
  /* settle each body on its own, far apart and with friction */
  for (int g = nt; g < N; g++) x[3*g] += 1000; n = N; double R[2] = { 0, 0 };
  /* the hashed grid copes with the distance; their pull on each other there is negligible */
  forces(); for (double t = 0; t < 14;) { double dt = step_(); double damp = exp(-dt * (t < 10 ? 1.5 : 0.4));
    for (int i = 0; i < 3*n; i++) { v[i] = (v[i] + 0.5*dt*a[i]) * damp; x[i] += dt*v[i]; } forces(); for (int i = 0; i < 3*n; i++) v[i] += 0.5*dt*a[i]; t += dt; }
  for (int w = 0; w < 2; w++) { int s = w ? nt : 0, e = w ? N : nt; double c[6] = {0}; for (int i = s; i < e; i++) for (int q = 0; q < 3; q++) { c[q] += x[3*i+q]/(e-s); c[3+q] += v[3*i+q]/(e-s); }
    double *rr = malloc((e-s)*8); for (int i = s; i < e; i++) { double d = 0; for (int q = 0; q < 3; q++) { x[3*i+q] -= c[q]; v[3*i+q] = 0; d += x[3*i+q]*x[3*i+q]; } rr[i-s] = sqrt(d); }
    double top = 0; for (int i = 0; i < e-s; i++) top = fmax(top, rr[i]); R[w] = top; double k = 0; for (int i = s; i < e; i++) k = fmax(k, rho[i]); fprintf(stderr, "body %d: %d particles, radius %.3f, densest %.0f kg/m3\n", w, e-s, top, k*RHOU); free(rr); }
  double rc = R[0] + R[1], M = Mt + Mi, vesc = sqrt(2*M/rc), L = rc*vesc*sinb, r0 = 3.6, v0 = sqrt(2*M/r0), vt = L/r0, vr = -sqrt(v0*v0 - vt*vt);
  fprintf(stderr, "impact speed %.2f km/s, angular momentum %.2f of Earth-Moon\n", vesc*VU/1000, L*Mt*Mi/M*ME*RE*VU/3.5e34);
  for (int i = 0; i < N; i++) { double f = i < nt ? -Mi/M : Mt/M; x[3*i] += f*r0; v[3*i] += f*vr; v[3*i+1] += f*vt; }
  FILE *o = fopen(argv[3], "wb"); int hd[2] = { N, nt }; fwrite(hd, 4, 2, o); for (int i = 0; i < N; i++) { unsigned char b = mat[i] | from[i] << 1; fwrite(&b, 1, 1, o); }
  double t = 0, out = 0; int k = 0, fr = 0; forces(); double end = hours*3600/TU;
  while (t <= end) {
    if (t >= out) { float th = t*TU/3600; fwrite(&th, 4, 1, o); for (int i = 0; i < N; i++) { float b[4] = { x[3*i], x[3*i+1], x[3*i+2], u[i]*EU/1e6 }; fwrite(b, 4, 4, o); } fr++; out = t + (th < 6 ? 300 : 1200)/TU;
      if (fr % 12 == 1) { double E = 0, Lz = 0; for (int i = 0; i < n; i++) { E += m_[i]*(u[i] + 0.5*(v[3*i]*v[3*i]+v[3*i+1]*v[3*i+1]+v[3*i+2]*v[3*i+2])); Lz += m_[i]*(x[3*i]*v[3*i+1]-x[3*i+1]*v[3*i]); } double pot = 0;
        #pragma omp parallel for reduction(+:pot) schedule(dynamic, 64)
        for (int i = 0; i < n; i++) for (int j = 0; j < i; j++) { double d0 = x[3*i]-x[3*j], d1 = x[3*i+1]-x[3*j+1], d2 = x[3*i+2]-x[3*j+2]; pot -= m_[i]*m_[j]/sqrt(d0*d0+d1*d1+d2*d2+0.0025); }
        E += pot;
        fprintf(stderr, "%.2f h, step %d, total energy %.5f, spin %.5f = %.2f Earth-Moon\n", th, k, E, Lz, Lz*ME*RE*VU/3.5e34); } }
    double dt = step_(); for (int i = 0; i < n; i++) { u[i] = fmax(u[i] + 0.5*dt*du[i], 1e-4); }
    for (int i = 0; i < 3*n; i++) { v[i] += 0.5*dt*a[i]; x[i] += dt*v[i]; } forces(); for (int i = 0; i < 3*n; i++) v[i] += 0.5*dt*a[i];
    for (int i = 0; i < n; i++) u[i] = fmax(u[i] + 0.5*dt*du[i], 1e-4);
    t += dt; k++;
  }
  /* what ended up where: bound to Earth and clear of it at its lowest point */
  double disk = 0, iron = 0, theia = 0, gone = 0, c[6] = {0}, mc = 0; for (int it = 0; it < 3; it++) { double cc[6] = {0}; mc = 0; for (int i = 0; i < n; i++) { double d = 0; for (int q = 0; q < 3; q++) d += pow(x[3*i+q]-c[q], 2); if (it == 0 || d < 2.25) { mc += m_[i]; for (int q = 0; q < 3; q++) { cc[q] += m_[i]*x[3*i+q]; cc[3+q] += m_[i]*v[3*i+q]; } } } for (int q = 0; q < 6; q++) c[q] = cc[q]/mc; }
  for (int i = 0; i < n; i++) { double r[3], w[3], r2 = 0, v2 = 0, rv = 0; for (int q = 0; q < 3; q++) { r[q] = x[3*i+q]-c[q]; w[q] = v[3*i+q]-c[3+q]; r2 += r[q]*r[q]; v2 += w[q]*w[q]; rv += r[q]*w[q]; }
    double e = 0.5*v2 - mc/sqrt(r2), l2 = r2*v2 - rv*rv; if (e > 0) { gone += m_[i]; continue; } double ec = sqrt(fmax(0, 1 + 2*e*l2/(mc*mc))), peri = l2/mc/(1+ec); if (peri > 1.05) { disk += m_[i]; if (mat[i]) iron += m_[i]; if (from[i]) theia += m_[i]; } }
  fprintf(stderr, "disk %.2f Moon masses, %.0f%% iron, %.0f%% from the impactor; escaped %.2f Moon masses; %d frames, %d steps\n", disk/0.0123, 100*iron/disk, 100*theia/disk, gone/0.0123, fr, k);
  fclose(o); return 0;
}
