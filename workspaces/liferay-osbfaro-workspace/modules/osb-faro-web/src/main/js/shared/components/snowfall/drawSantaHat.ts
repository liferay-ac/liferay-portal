/**
 * Draws a Santa hat with the center of its brim at the origin, for a head of
 * the given width.
 */
export function drawSantaHat(
	context: CanvasRenderingContext2D,
	headWidth: number
) {
	context.save();
	context.scale(headWidth, headWidth);

	context.lineJoin = 'round';
	context.lineWidth = 0.025;

	// The cone, with its tip folded over to the right

	context.beginPath();
	context.moveTo(-0.54, 0);
	context.bezierCurveTo(-0.5, -0.5, -0.2, -0.88, 0.16, -0.86);
	context.bezierCurveTo(0.5, -0.84, 0.72, -0.6, 0.8, -0.26);
	context.bezierCurveTo(0.66, -0.42, 0.54, -0.48, 0.42, -0.48);
	context.bezierCurveTo(0.5, -0.32, 0.54, -0.16, 0.54, 0);
	context.closePath();
	context.fillStyle = '#d6212f';
	context.fill();
	context.strokeStyle = '#9c1420';
	context.stroke();

	// The fold

	context.beginPath();
	context.moveTo(0.42, -0.48);
	context.quadraticCurveTo(0.3, -0.56, 0.12, -0.54);
	context.stroke();

	context.fillStyle = '#fff';
	context.strokeStyle = '#c9d3e0';

	// The pompom

	context.beginPath();
	context.arc(0.8, -0.2, 0.14, 0, Math.PI * 2);
	context.fill();
	context.stroke();

	// The brim

	context.beginPath();
	context.roundRect(-0.62, -0.12, 1.24, 0.24, 0.12);
	context.fill();
	context.stroke();

	context.restore();
}
