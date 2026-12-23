/**
 * Where the hat sits on a photo, as fractions of its size: the center of the
 * brim, the width of the head, and the tilt of the head in radians.
 */
export interface IHead {
	tilt: number;
	width: number;
	x: number;
	y: number;
}

export interface IPhoto {
	head: IHead;
	url: string;
}

export const PHOTOS: IPhoto[] = [
	{
		head: {tilt: 0.05, width: 0.29, x: 0.48, y: 0.25},
		url: String(new URL('./photos/CaioERP.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.08, width: 0.32, x: 0.5, y: 0.14},
		url: String(new URL('./photos/bruna-abreu.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.1, width: 0.4, x: 0.55, y: 0.29},
		url: String(new URL('./photos/deborah-silva.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.03, width: 0.43, x: 0.46, y: 0.16},
		url: String(new URL('./photos/drew-hoffer.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.08, width: 0.4, x: 0.45, y: 0.25},
		url: String(new URL('./photos/ealonso.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.05, width: 0.52, x: 0.57, y: 0.28},
		url: String(new URL('./photos/fmarcio.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.03, width: 0.5, x: 0.57, y: 0.26},
		url: String(new URL('./photos/interaminense.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0, width: 0.4, x: 0.5, y: 0.27},
		url: String(new URL('./photos/joe-pak.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.12, width: 0.44, x: 0.52, y: 0.17},
		url: String(new URL('./photos/julia-lee.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0, width: 0.43, x: 0.51, y: 0.29},
		url: String(new URL('./photos/lesliewong92.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.1, width: 0.39, x: 0.6, y: 0.23},
		url: String(new URL('./photos/marcosapmf.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.1, width: 0.5, x: 0.52, y: 0.18},
		url: String(new URL('./photos/nNilton.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.08, width: 0.4, x: 0.55, y: 0.14},
		url: String(new URL('./photos/rachaelkoestartyo.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0.12, width: 0.33, x: 0.51, y: 0.16},
		url: String(new URL('./photos/rafaellajordao.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0, width: 0.6, x: 0.45, y: 0.22},
		url: String(new URL('./photos/riccardo-ferrari.jpg', import.meta.url)),
	},
	{
		head: {tilt: 0, width: 0.26, x: 0.47, y: 0.22},
		url: String(new URL('./photos/tiago-ds.jpg', import.meta.url)),
	},
];
