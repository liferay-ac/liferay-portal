import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {createClickBursts} from './createClickBursts';
import {createSleigh} from './createSleigh';
import {drawSantaHat} from './drawSantaHat';
import {IHead, PHOTOS} from './photos';

const FLAKE_COUNT = 140;
const PHOTO_INTERVAL_MAX = 9000;
const PHOTO_INTERVAL_MIN = 4000;

interface IFlake {
	drift: number;
	phase: number;
	radius: number;
	speed: number;
	x: number;
	y: number;
}

interface ILoadedPhoto {
	head: IHead;
	image: HTMLImageElement;
}

interface IFallingPhoto extends IFlake, ILoadedPhoto {
	spin: number;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);

const createFlake = (width: number, y: number): IFlake => {
	const radius = random(1.5, 5);

	return {
		drift: random(8, 30),
		phase: random(0, Math.PI * 2),
		radius,
		speed: 20 + radius * 14,
		x: random(0, width),
		y,
	};
};

const shuffle = <T,>(items: T[]): T[] => {
	const shuffled = items.slice();

	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));

		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}

	return shuffled;
};

const startSnowfall = (canvas: HTMLCanvasElement) => {
	const context = canvas.getContext('2d');

	if (!context) {
		return () => {};
	}

	const loadedPhotos: ILoadedPhoto[] = PHOTOS.map(({head, url}) => {
		const image = new Image();

		image.src = url;

		return {head, image};
	});

	const clickBursts = createClickBursts(context);
	const sleigh = createSleigh(context);

	let height = 0;
	let width = 0;

	const resize = () => {
		const ratio = window.devicePixelRatio || 1;

		height = window.innerHeight;
		width = window.innerWidth;

		canvas.height = height * ratio;
		canvas.width = width * ratio;

		context.setTransform(ratio, 0, 0, ratio, 0, 0);
	};

	resize();

	window.addEventListener('resize', resize);

	const flakes = Array.from({length: FLAKE_COUNT}, () =>
		createFlake(width, random(-height, height))
	);

	let photos: IFallingPhoto[] = [];
	let queue: ILoadedPhoto[] = [];

	const drawFlake = ({radius, x, y}: IFlake) => {
		context.beginPath();
		context.arc(x, y, radius, 0, Math.PI * 2);
		context.fill();
		context.stroke();
	};

	const drawPhoto = (
		{head, image, phase, radius, spin, y}: IFallingPhoto,
		x: number,
		seconds: number
	) => {
		context.save();
		context.translate(x, y);
		context.rotate(Math.sin(seconds * spin + phase) * 0.35);

		context.beginPath();
		context.arc(0, 0, radius + 4, 0, Math.PI * 2);
		context.fillStyle = '#fff';
		context.shadowBlur = 12;
		context.shadowColor = 'rgba(39, 40, 51, 0.35)';
		context.fill();

		context.shadowColor = 'transparent';

		// The hat is drawn after the clip is lifted, so it can stick out of the
		// circle.

		context.save();
		context.beginPath();
		context.arc(0, 0, radius, 0, Math.PI * 2);
		context.clip();
		context.drawImage(image, -radius, -radius, radius * 2, radius * 2);
		context.restore();

		context.translate((head.x * 2 - 1) * radius, (head.y * 2 - 1) * radius);
		context.rotate(head.tilt);
		drawSantaHat(context, head.width * radius * 2);
		context.restore();
	};

	let frameId = 0;
	let nextPhotoAt = performance.now() + 1500;
	let previous = performance.now();

	const tick = (now: number) => {

		// A background tab stops the frames, so the elapsed time is capped to
		// keep everything from jumping when the tab comes back.

		const elapsed = Math.min((now - previous) / 1000, 0.1);
		const seconds = now / 1000;

		previous = now;

		context.clearRect(0, 0, width, height);

		// The pages are mostly white, so the flakes need a blue tint and an
		// outline to be visible.

		context.fillStyle = 'rgba(214, 232, 255, 0.9)';
		context.lineWidth = 0.75;
		context.strokeStyle = 'rgba(110, 160, 225, 0.6)';

		flakes.forEach((flake) => {
			flake.y += flake.speed * elapsed;

			if (flake.y > height + flake.radius) {
				Object.assign(flake, createFlake(width, -10));
			}

			drawFlake({
				...flake,
				x:
					flake.x +
					Math.sin(seconds * 0.8 + flake.phase) * flake.drift,
			});
		});

		if (now >= nextPhotoAt) {
			if (!queue.length) {
				queue = shuffle(loadedPhotos);
			}

			const next = queue.pop();

			if (next?.image.complete && next.image.naturalWidth) {
				const radius = random(34, 50);

				photos.push({
					...createFlake(width, -radius * 2),
					...next,
					radius,
					speed: random(70, 110),
					spin: random(0.8, 1.6),
					x: random(radius * 2, width - radius * 2),
				});
			}

			nextPhotoAt = now + random(PHOTO_INTERVAL_MIN, PHOTO_INTERVAL_MAX);
		}

		photos.forEach((photo) => {
			photo.y += photo.speed * elapsed;

			drawPhoto(
				photo,
				photo.x + Math.sin(seconds + photo.phase) * photo.drift,
				seconds
			);
		});

		photos = photos.filter(({radius, y}) => y < height + radius * 3);

		sleigh.draw(elapsed);

		clickBursts.draw(elapsed);

		frameId = requestAnimationFrame(tick);
	};

	frameId = requestAnimationFrame(tick);

	return () => {
		cancelAnimationFrame(frameId);

		clickBursts.destroy();

		sleigh.destroy();

		window.removeEventListener('resize', resize);
	};
};

// A page can hold more than one app, and each one renders its own shell, but
// it should snow only once.

let mounted = false;

const Snowfall: React.FC = () => {
	const [active, setActive] = useState(false);

	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		if (
			mounted ||
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
		) {
			return;
		}

		mounted = true;

		setActive(true);

		return () => {
			mounted = false;
		};
	}, []);

	useEffect(() => {
		if (active && canvasRef.current) {
			return startSnowfall(canvasRef.current);
		}
	}, [active]);

	if (!active) {
		return null;
	}

	return createPortal(
		<canvas
			aria-hidden="true"
			ref={canvasRef}
			style={{
				height: '100vh',
				left: 0,
				pointerEvents: 'none',
				position: 'fixed',
				top: 0,
				width: '100vw',
				zIndex: 9999,
			}}
		/>,
		document.body
	);
};

export default Snowfall;
