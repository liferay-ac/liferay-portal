const HEIGHT = 48;
const WIDTH = 60;

// How far the sleigh flies behind and below the cursor, so that it never covers
// the point that clicks. It is farther on the left turn, where the arrow of the
// cursor is in between.

const GAP_LEFT = 24;
const GAP_RIGHT = 10;
const GAP_Y = 4;

const FOLLOW_SPEED = 14;
const LIFETIME = 0.9;
const MAX_SPARKLES = 250;
const SPARKLE_COLORS = ['#ffc933', '#ffe08a', '#8fc1ff', '#d6e8ff', '#ff6b6b'];
const SPARKLE_GAP = 7;
const TURN_DISTANCE = 6;

interface ISparkle {
	age: number;
	color: string;
	size: number;
	spin: number;
	star: boolean;
	velocityX: number;
	velocityY: number;
	x: number;
	y: number;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);

const createSleighURL = (facingLeft: boolean) => {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<g ${facingLeft ? `transform="translate(${WIDTH} 0) scale(-1 1)"` : ''} stroke-linecap="round" stroke-linejoin="round">
<path d="M5 44H46Q57 44 57 34V25M15 37V44M39 37V44" fill="none" stroke="#fff" stroke-width="5"/>
<path d="M5 44H46Q57 44 57 34V25M15 37V44M39 37V44" fill="none" stroke="#c98a00" stroke-width="2.4"/>
<path d="M7 20Q3 8 13 8Q23 9 22 26H9Z" fill="#8a5a2b" stroke="#fff"/>
<path d="M9 13Q13 15 18 12" fill="none" stroke="#ffd23f" stroke-width="2"/>
<path d="M22 31Q21 18 31 18Q40 19 40 31Z" fill="#e5303d" stroke="#fff"/>
<path d="M33 24 43 25" stroke="#e5303d" stroke-width="4.5"/>
<circle cx="44.5" cy="25" r="2.3" fill="#2b2b33"/>
<circle cx="32" cy="13" r="6" fill="#f7c9a5"/>
<path d="M26 14Q26 24 34 23Q40 21 38.5 14.5Q34 17 26 14Z" fill="#fff" stroke="#c9d3e0" stroke-width="0.7"/>
<circle cx="35" cy="12" r="0.9" fill="#2b2b33"/>
<circle cx="38" cy="13.5" r="1.3" fill="#e88a73"/>
<path d="M26 9Q27 1 33 2Q38 4 38 9Z" fill="#d6212f"/>
<path d="M32 2Q24 0 21 6" fill="none" stroke="#d6212f" stroke-width="3"/>
<circle cx="21" cy="7.5" r="2.5" fill="#fff" stroke="#c9d3e0" stroke-width="0.7"/>
<rect x="24.5" y="7.5" width="15" height="3.6" rx="1.8" fill="#fff" stroke="#c9d3e0" stroke-width="0.7"/>
<path d="M4 19Q4 38 14 38H41Q51 37 51 24Q46 30 39 29H20Q11 28 10 18Q7 15 4 19Z" fill="#b3131f" stroke="#fff"/>
<path d="M9 28Q12 34 18 34H40Q45 33 47 30" fill="none" stroke="#ffd23f" stroke-width="1.6"/>
</g></svg>`;

	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const createSleighImage = (facingLeft: boolean) => {
	const image = new Image();

	image.src = createSleighURL(facingLeft);

	return image;
};

const drawStar = (context: CanvasRenderingContext2D, size: number) => {
	context.beginPath();

	for (let i = 0; i < 8; i++) {
		const angle = (i / 8) * Math.PI * 2;
		const radius = i % 2 ? size * 0.35 : size;

		context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
	}

	context.closePath();
};

/**
 * Makes Santa's sleigh fly behind the cursor, facing the way the mouse moves and
 * leaving a trail of stars and snow. The cursor itself stays as it is. The
 * caller draws the sleigh on each frame.
 */
export function createSleigh(context: CanvasRenderingContext2D) {
	const images = {
		left: createSleighImage(true),
		right: createSleighImage(false),
	};

	let direction: 'left' | 'right' = 'right';
	let pointer: {x: number; y: number} | null = null;
	let sleigh: {x: number; y: number} | null = null;
	let sparkles: ISparkle[] = [];
	let traveled = 0;
	let turning = 0;

	// The center of the sleigh when it has caught up with the cursor

	const getTarget = ({x, y}: {x: number; y: number}) => ({
		x:
			direction === 'right'
				? x - GAP_RIGHT - WIDTH / 2
				: x + GAP_LEFT + WIDTH / 2,
		y: y + GAP_Y + HEIGHT / 2,
	});

	const addSparkle = (x: number, y: number) => {
		const back = direction === 'right' ? -1 : 1;

		sparkles.push({
			age: 0,
			color: SPARKLE_COLORS[
				Math.floor(Math.random() * SPARKLE_COLORS.length)
			],
			size: random(2.5, 7),
			spin: random(-3, 3),
			star: Math.random() < 0.6,
			velocityX: back * random(10, 50),
			velocityY: random(-15, 35),
			x: x + back * random(WIDTH / 2 - 8, WIDTH / 2 + 4),
			y: y + random(-2, 18),
		});
	};

	const onPointerMove = ({clientX: x, clientY: y}: PointerEvent) => {
		const deltaX = pointer ? x - pointer.x : 0;

		pointer = {x, y};

		// The sleigh turns only after some pixels the other way, so that a
		// trembling hand does not make it flicker.

		if (deltaX) {
			turning =
				Math.sign(deltaX) === Math.sign(turning)
					? turning + deltaX
					: deltaX;

			if (Math.abs(turning) >= TURN_DISTANCE) {
				direction = turning > 0 ? 'right' : 'left';
			}
		}

		if (!sleigh) {
			sleigh = getTarget(pointer);
		}
	};

	const onPointerLeave = () => {
		pointer = null;
		sleigh = null;
	};

	document.documentElement.addEventListener('pointerleave', onPointerLeave);

	window.addEventListener('pointermove', onPointerMove, true);

	const moveSleigh = (elapsed: number) => {
		if (!pointer || !sleigh) {
			return;
		}

		const {x, y} = sleigh;

		const progress = 1 - Math.exp(-FOLLOW_SPEED * elapsed);
		const target = getTarget(pointer);

		const deltaX = (target.x - x) * progress;
		const deltaY = (target.y - y) * progress;

		// Sparkles are spread along the path, so a fast move leaves no gaps

		const distance = Math.hypot(deltaX, deltaY);

		for (
			let position = SPARKLE_GAP - traveled;
			position <= distance;
			position += SPARKLE_GAP
		) {
			addSparkle(
				x + (deltaX * position) / distance,
				y + (deltaY * position) / distance
			);
		}

		sleigh = {x: x + deltaX, y: y + deltaY};
		sparkles = sparkles.slice(-MAX_SPARKLES);
		traveled = (traveled + distance) % SPARKLE_GAP;
	};

	return {
		destroy: () => {
			document.documentElement.removeEventListener(
				'pointerleave',
				onPointerLeave
			);

			window.removeEventListener('pointermove', onPointerMove, true);
		},
		draw: (elapsed: number) => {
			moveSleigh(elapsed);

			sparkles.forEach((sparkle) => {
				sparkle.age += elapsed;
				sparkle.x += sparkle.velocityX * elapsed;
				sparkle.y += sparkle.velocityY * elapsed;
			});

			sparkles = sparkles.filter(({age}) => age < LIFETIME);

			sparkles.forEach(({age, color, size, spin, star, x, y}) => {
				const remaining = 1 - age / LIFETIME;

				context.save();
				context.fillStyle = color;
				context.globalAlpha = remaining;
				context.lineWidth = 0.6;
				context.strokeStyle = 'rgba(120, 90, 30, 0.45)';
				context.translate(x, y);
				context.rotate(age * spin);

				if (star) {
					drawStar(context, size * (0.5 + remaining * 0.5));
				}
				else {
					context.beginPath();
					context.arc(0, 0, size * 0.4, 0, Math.PI * 2);
				}

				context.fill();
				context.stroke();
				context.restore();
			});

			const image = images[direction];

			if (sleigh && image.complete && image.naturalWidth) {
				context.drawImage(
					image,
					sleigh.x - WIDTH / 2,
					sleigh.y - HEIGHT / 2,
					WIDTH,
					HEIGHT
				);
			}
		},
	};
}
