const GRAVITY = 520;
const ICONS = ['🎄', '🎁', '⭐', '🔔', '🎅', '🦌', '⛄', '🍪', '❄️'];
const ICONS_PER_CLICK = 12;
const LIFETIME = 1.4;

interface IParticle {
	age: number;
	icon: string;
	rotation: number;
	size: number;
	spin: number;
	velocityX: number;
	velocityY: number;
	x: number;
	y: number;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Throws Christmas icons from every point the user clicks. The caller draws
 * them on each frame.
 */
export function createClickBursts(context: CanvasRenderingContext2D) {
	let particles: IParticle[] = [];

	const onPointerDown = ({clientX, clientY}: PointerEvent) => {
		for (let i = 0; i < ICONS_PER_CLICK; i++) {
			const angle =
				(i / ICONS_PER_CLICK) * Math.PI * 2 + random(-0.2, 0.2);
			const speed = random(120, 300);

			particles.push({
				age: 0,
				icon: ICONS[Math.floor(Math.random() * ICONS.length)],
				rotation: random(-0.5, 0.5),
				size: random(18, 32),
				spin: random(-4, 4),
				velocityX: Math.cos(angle) * speed,
				velocityY: Math.sin(angle) * speed - 140,
				x: clientX,
				y: clientY,
			});
		}
	};

	// Capture, so that a component that stops the event does not stop the burst

	window.addEventListener('pointerdown', onPointerDown, true);

	return {
		destroy: () =>
			window.removeEventListener('pointerdown', onPointerDown, true),
		draw: (elapsed: number) => {
			particles.forEach((particle) => {
				particle.age += elapsed;
				particle.rotation += particle.spin * elapsed;
				particle.velocityY += GRAVITY * elapsed;
				particle.x += particle.velocityX * elapsed;
				particle.y += particle.velocityY * elapsed;
			});

			particles = particles.filter(({age}) => age < LIFETIME);

			particles.forEach(({age, icon, rotation, size, x, y}) => {
				const scale = Math.min(age / 0.12, 1);

				context.save();
				context.fillStyle = '#000';
				context.font = `${size}px sans-serif`;
				context.globalAlpha = Math.min((LIFETIME - age) / 0.5, 1);
				context.textAlign = 'center';
				context.textBaseline = 'middle';
				context.translate(x, y);
				context.rotate(rotation);
				context.scale(scale, scale);
				context.fillText(icon, 0, 0);
				context.restore();
			});
		},
	};
}
