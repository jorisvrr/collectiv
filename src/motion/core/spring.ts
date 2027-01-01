export type Spring = { x: number; v: number };

export const createSpring = (): Spring => ({ x: 0, v: 0 });

/** One step of a spring with stiffness k and damping c. Changes the spring and returns its new position. */
export const spring = (s: Spring, to: number, dt: number, k = 26, c = 7.2): number => {
  s.v += (k * (to - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
  return s.x;
};
