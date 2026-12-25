import { SpriteTint } from './spriteTint';

/** The parts of the villagers' pictures that can be dyed. */
export const hair = (to: string): SpriteTint => ({ hue: [8, 36], sat: 0.25, light: [0.14, 0.5], y: [0, 0.42], to });
export const dress = (to: string): SpriteTint => ({ hue: [345, 18], sat: 0.4, light: [0.14, 0.6], y: [0.4, 0.93], to });
export const hood = (to: string): SpriteTint => ({ hue: [340, 12], sat: 0.35, light: [0.12, 0.55], y: [0, 0.93], to });
export const tunic = (to: string): SpriteTint => ({ hue: [190, 230], sat: 0.25, light: [0.2, 0.8], y: [0.4, 0.9], to });
export const overalls = (to: string): SpriteTint => ({ hue: [85, 175], sat: 0.08, light: [0.15, 0.75], y: [0.4, 0.95], to });
