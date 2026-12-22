/** The whole sky in eight kinds of light. Pictures are made by scripts/sky/build.py; sources in docs/CREDITS.md. */
export interface Band {
  id: string; name: string;
  /** Typical wavelength, metres. */
  metres: number;
  /** A thing about as long as the wave. */
  like: string;
  shows: string;
  /** Can it be seen from the ground? */
  ground: string;
  source: string;
}
/** Longest waves first. */
export const BANDS: readonly Band[] = [
  { id: 'radio', name: 'Radio', metres: 0.73, like: 'a big step', ground: 'Yes, day or night and through cloud', source: 'Three big radio dishes, 1960s and 70s',
    shows: 'Electrons whirling round the galaxy’s magnetic field at nearly the speed of light. The brightest knots are wrecks of exploded stars, such as Cassiopeia A, and whole faraway galaxies, such as Cygnus A. The great faint loop is a nearby shell of gas, probably blown by exploding stars.' },
  { id: 'hydrogen', name: 'Radio from cold hydrogen', metres: 0.211, like: 'a hand', ground: 'Yes, through cloud too', source: 'Effelsberg and Parkes radio dishes, 2016',
    shows: 'Cold hydrogen gas, the raw stuff of stars. It has a radio note of its own at 21 centimetres. This is how the spiral shape of our galaxy was first traced, because these waves pass straight through dust.' },
  { id: 'microwave', name: 'Microwaves', metres: 0.0049, like: 'a grain of rice', ground: 'Partly, from high, dry places', source: 'WMAP spacecraft, NASA, 2001 to 2010',
    shows: 'The afterglow of the Big Bang. It comes from every direction, and has been on its way for 13.8 billion years. The speckles are differences of about one part in 100,000, the seeds of all later galaxies. The red stripe is our own galaxy in the way.' },
  { id: 'far', name: 'Far infrared', metres: 1e-4, like: 'the width of a hair', ground: 'No, water vapour in the air stops it', source: 'IRAS spacecraft, 1983',
    shows: 'Warm dust, at about 250 degrees below freezing. Where visible light shows dark lanes, here they glow. Bright knots are where stars are being born. The two black slivers were missed when the spacecraft ran out of coolant.' },
  { id: 'near', name: 'Near infrared', metres: 1.7e-6, like: 'a bacterium', ground: 'Yes, in part', source: '2MASS, two telescopes in Arizona and Chile, 1997 to 2001',
    shows: 'Hundreds of millions of cool stars. This light slips through most of the dust, so the galaxy’s bright middle bulge comes into view, which our eyes can never see.' },
  { id: 'visible', name: 'Visible light', metres: 5.5e-7, like: 'a very small bacterium', ground: 'Yes. Our eyes are made for it', source: 'Gaia spacecraft, 2014 to 2017',
    shows: 'Ordinary starlight, added up from 1.8 billion stars, with colours made stronger. Dust near us blocks the view and reddens what lies behind.' },
  { id: 'xray', name: 'X-rays', metres: 2e-9, like: 'a few atoms side by side', ground: 'No, the air stops them, luckily for us', source: 'ROSAT spacecraft, 1990 to 1991',
    shows: 'Gas at a million degrees and more. Orange is cooler, blue is hotter. The round patches are old exploded stars, and the brightest point is Scorpius X-1, a dead star pulling gas off its neighbour. The thin stripes are left from how the spacecraft swept the sky.' },
  { id: 'gamma', name: 'Gamma rays', metres: 1e-15, like: 'the middle of an atom', ground: 'No, only the flashes they make in the air', source: 'Fermi spacecraft, from 2008',
    shows: 'The most violent places there are. The band glows where fast particles slam into gas. Many dots are giant black holes in distant galaxies, firing jets straight at us. Others are spinning dead stars.' },
];
