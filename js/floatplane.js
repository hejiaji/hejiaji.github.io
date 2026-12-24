// Paths stay fixed across frames even as the plane banks and travels.
const outlines = new Map();

// A high-wing harbour floatplane, facing right in a 100-unit drawing space.
export function drawSeaplane(ctx, time, day) {
    const ink = '#113458',
        yellow = day ? '#ffbf24' : '#ffd04c';
    const blue = '#075b9c',
        orange = '#ed8323',
        cream = '#fff5d5';
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = ink;
    function shape(path, colour, width = 0) {
        if (!outlines.has(path)) outlines.set(path, new Path2D(path));
        const outline = outlines.get(path);
        if (colour) {
            ctx.fillStyle = colour;
            ctx.fill(outline);
        }
        if (width) {
            ctx.lineWidth = width;
            ctx.stroke(outline);
        }
    }

    // Far wing and floats. Offset the pontoons to show the bank of the aircraft.
    shape('M0 -13 L33 -10 Q37 -8 33 -6 L6 -5Z', orange, 1.6);
    shape('M-13 15 L-3 5 L4 15 M18 15 L25 5 L31 15', null, 2.3);
    shape('M-14 14 L29 14 Q36 14 41 11 Q39 19 19 20 L18 18 L-8 18Z', blue, 1.6);
    shape('M-19 21 L-7 6 L0 21 M12 21 L22 6 L27 20', null, 2.3);
    shape('M-26 20 L20 20 Q29 20 34 16 Q33 24 10 27 L9 25 L-19 24Z', cream, 1.7);
    shape('M-21 22 L16 22 L31 19 Q23 23 11 26 L9 24 L-18 23Z', blue);

    // Rudder, cabin and rounded radial-engine cowling.
    shape(
        'M-45 1 L-49 -21 Q-45 -23 -40 -20 L-29 -5 L-12 -6 L-2 -13 L17 -13 L27 -5 L37 -5 Q43 -5 43 0 L43 5 Q42 9 31 9 L-5 9Z',
        yellow,
        2
    );
    shape('M-47 -17 L-38 -16 L-35 -12 L-47 -13Z', blue);
    shape('M-42 0 L33 2 L33 6 L-4 6Z', blue);
    shape('M-16 5 L32 6 L31 8 L-5 8Z', orange);
    shape('M-50 -4 L-32 -4 L-26 0 L-45 0Z', cream, 1.6);
    shape('M-8 -2 L0 -10 L16 -10 L25 -2Z', ink, 1.4);
    shape('M-4 -3 L1 -9 H5 V-3Z M8 -3 V-9 H14 V-3Z M17 -3 V-8 L22 -3Z', day ? '#71d7e3' : '#ffe5a0');
    shape('M33 -5 V8 M42 2 H47', null, 2);
    shape('M35 -3 H39 Q42 -3 41 0 H35Z', cream);

    // Upper wing with a narrow sunlit leading edge and a single diagonal brace.
    shape('M-17 -17 L-4 6', null, 2.1);
    shape('M-24 -22 L2 -22 L19 -12 L-4 -12 Q-15 -13 -24 -19Z', yellow, 1.8);
    shape('M-22 -21 H2 L5 -19 H-21Z', cream);
    shape('M-17 -17 L8 -17 L15 -13 L-5 -13Z', orange);

    // A spinning propeller seen almost edge-on.
    const phase = time * 20 + 0.3;
    ctx.translate(46, 2);
    ctx.fillStyle = day ? '#aacfdc75' : '#fff8db65';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    const dx = 2.6 * Math.sin(phase),
        dy = 15 * Math.cos(phase);
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.lineWidth = 2.7;
    ctx.strokeStyle = day ? ink : cream;
    ctx.stroke();
    ctx.strokeStyle = ink;
    shape('M-2 -3 Q4 -3 4 0 Q4 3 -2 3Z', orange, 1.5);
    ctx.restore();
}
