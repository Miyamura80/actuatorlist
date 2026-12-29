// How a scene is photographed: the light, the lens and the floor. Everything
// stands on the site's black page.
export interface Look {
    // Room around the subject.
    margin: number;
    // Direction of the key light, its half size over its distance, and its
    // strength; then the strength and turn of the light around the set.
    key: [number, number, number];
    box: number;
    power: number;
    ambient: number;
    turn: number;
    // Lens opening as a share of the scene's reach: larger blurs more.
    aperture: number;
    // How much the floor mirrors.
    sheen: number;
}

// Every part laid out under large soft boxes: explodes and process loops.
export const STUDIO: Look = {
    margin: 1.12,
    key: [-0.5, 1, 0.75],
    box: 0.42,
    power: 3.4,
    ambient: 1.15,
    turn: 0,
    aperture: 0.012,
    sheen: 0.3,
};

// The robots, one side opened to show their drives: the key light comes round
// to the front so it reaches inside.
export const CUTAWAY: Look = {
    margin: 1.16,
    key: [-0.15, 1, 0.9],
    box: 0.42,
    power: 3.4,
    ambient: 1.1,
    turn: 0.4,
    aperture: 0.01,
    sheen: 0.27,
};
