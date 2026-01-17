const holes = new Map();
const KING_PTS = 2;
const MAX_ADD_TIME = 18000;
const MAX_BEG_TIME = 20000;
const MIN_INTERVAL = 2000;
const progress = document.querySelector("nav img");
const REG_PTS = 1;
const STATE_INTERVAL = 500;
const states = ["fed", "hungry", "leaving", "sad"];
const types = ["", "king-"];
let fed = 0;

function changeGraphic(mole) {
    return new Promise((resolve, reject) => {
        const file = `${mole.type}mole-${mole.state}.png`;
        mole.element.onload = () => resolve(mole.element);
        mole.element.onerror = () => reject(new Error(`Failed to load image from ${file}`));
        mole.element.classList = mole.state;
        mole.element.src = file;
    });
}

function feed(mole) {
    const hole = holes.get(mole.target.parentElement);
    fed++;
    if (hole.mole.type === types[1]) {
        fed++;
    }
    progress.style.objectPosition = `${fed * 10 - 10}% 0`;
    hole.mole.changeState(states[0]);
}

function generateImageDOM(state, type) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const file = `${type}mole-${state}.png`;
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Unable to load ${file}`));
        img.classList = state;
        img.src = file;
        img.hidden = false;
        if (state === states[1]) {
            img.addEventListener("click", feed);
        }
    });
}

function generateInterval() {
    return Math.random() * MAX_ADD_TIME + MIN_INTERVAL;
}

async function generateMole(hole, dom, holes, state) {
    if(holes.get(dom) === hole) {
        const type = generateType();
        const validState = states.includes(state) ? state : states[1];
        const element = await generateImageDOM(validState, type);
        element.classList = validState;
        dom.appendChild(element);
        hole.mole = {
            element: element,
            state: validState,
            type: type,
            async changeState(newState) {
                if (states.includes(newState)) {
                    if (this.state !== newState) {
                        if (newState === states[1]) {
                            this.element.addEventListener("click", feed);
                        } else if (this.state === states[1]) {
                            this.element.removeEventListener("click", feed);
                        }
                    }
                    this.state = newState;
                    await changeGraphic(this);
                }
            },
            async hide() {
                await this.changeState(states[2]);
                await wait(STATE_INTERVAL);
                this.element.hidden = true;
            },
            show() {
                this.element.hidden = false;
            },
            async beg() {
                const maxBegTime = wait(MAX_BEG_TIME);
                const fedMole = new Promise(resolve => {
                    const check = async() => {
                        if (this.state === states[0]) {
                            resolve(states[0]);
                        } else {
                            await new Promise(r => setTimeout(r, 0));
                            check();
                        }
                    };
                    check();
                });
                await this.changeState(states[1]);
                const result = await Promise.race([maxBegTime, fedMole]);
                if (this.state === states[1] && result !== states[0]) {
                    await this.changeState(states[3]);
                }
                await wait(STATE_INTERVAL);
            }
        };
    }
}

function generateType() {
    return types[Math.floor(Math.random() * types.length)];
}

async function loopHole(hole, dom, holes) {
    progress.style.objectPosition = `${fed * 10 - 10}% 0`;
    if (fed < 10) {
        await generateMole(hole, dom, holes, states[1]);
        await hole.mole.beg();
        await hole.removeMole();
        loopHole(hole, dom, holes);
    } else {
        success();
        return;
    }
}

function success() {
    const screen = document.querySelectorAll("nav, main");
    screen.forEach(element => {
        element.style.display = "none";
    });
    const background = document.querySelector("body");
    background.style.backgroundImage = "url('win.png')";
}

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

document.querySelectorAll('.hole').forEach(dom => {
    const hole = {
        element: dom,
        intermission: null,
        mole: null,
        async removeMole() {
            if (this.mole !== null) {
                this.intermission = generateInterval();
                if (this.mole.element) {
                    if (!this.mole.element.hidden) {
                        await this.mole.hide();
                    }
                    this.mole.element.remove();
                }
                await wait(this.intermission);
                this.mole = null;
                this.intermission = null;
            }
        }
    };
    holes.set(hole.element, hole);
});
holes.forEach(loopHole);