import { useEffect, useRef, useState, type PointerEvent } from 'react';
import styles from '@/ui/components/comparisons/viewer.module.css';

type Props = {
    before: string;
    after: string;
    diff: string;
    mode: string;
    zoom: number;
    value: number;
    onChange: (value: number) => void;
};

// Read the diff in strips so even tall pages only need a small canvas.
function changes(image: HTMLImageElement) {
    const canvas = document.createElement('canvas');
    const width = canvas.width = image.naturalWidth;
    const height = canvas.height = 128;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const regions: number[] = [];

    if (!context) {
        return regions;
    }

    let previous = -100;
    for (let top = 0; top < image.naturalHeight; top += height) {
        const rows = Math.min(height, image.naturalHeight - top);
        context.drawImage(image, 0, top, width, rows, 0, 0, width, rows);
        const data = context.getImageData(0, 0, width, rows).data;
        for (let row = 0; row < rows; row++) {
            for (let i = row * width * 4; i < (row + 1) * width * 4; i += 4) {
                if (data[i] === 255 && !data[i + 1] && !data[i + 2]) {
                    if (top + row - previous > 40) {
                        regions.push((top + row) / image.naturalHeight);
                    }

                    previous = top + row;
                    break;
                }
            }
        }
    }

    return regions;
}

export function ScreenshotFrames({ before, after, diff, mode, zoom, value, onChange }: Props) {
    const stage = useRef<HTMLDivElement>(null);
    const drag = useRef<{ x: number; y: number; split: boolean } | null>(null);
    const [regions, setRegions] = useState<number[]>([]);
    const [region, setRegion] = useState(-1);
    // Match canvas heights without stretching the shorter page or limiting synchronized scroll.
    const [aspect, setAspect] = useState(0);
    function measure(image: HTMLImageElement) {
        const ratio = image.naturalHeight / image.naturalWidth;
        setAspect(previous => Math.max(previous, ratio));
    }
    const [failed, setFailed] = useState(false);
    const side = mode === 'side';
    const split = mode === 'split';
    const layered = split || mode === 'overlay';
    const dual = layered || side;
    const panels = side ? [before, after] : [mode === 'diff' ? diff : mode === 'baseline' || layered ? before : after];

    useEffect(() => {
        if (!diff) {
            return;
        }

        const image = new Image();
        image.onload = () => {
            measure(image);
            setRegions(changes(image));
        };
        image.src = diff;

        return () => {
            image.onload = null;
        };
    }, [diff]);

    function sync(source: HTMLDivElement) {
        if (!side) {
            return;
        }

        stage.current?.querySelectorAll<HTMLDivElement>('[data-pane]').forEach(pane => {
            if (source !== pane && (Math.abs(source.scrollTop - pane.scrollTop) > 1 || source.scrollLeft !== pane.scrollLeft)) {
                pane.scrollTop = source.scrollTop;
                pane.scrollLeft = source.scrollLeft;
            }
        });
    }

    function jump() {
        const next = (region + 1) % regions.length;
        setRegion(next);
        stage.current?.querySelectorAll<HTMLDivElement>('[data-pane]').forEach(pane => {
            const frame = pane.firstElementChild;

            if (frame) {
                pane.scrollTop = regions[next] * frame.clientHeight - pane.clientHeight / 4;
            }
        });
    }

    function move(event: PointerEvent<HTMLDivElement>) {
        const point = drag.current;

        if (!point) {
            return;
        }

        const pane = event.currentTarget;

        if (point.split) {
            const box = pane.firstElementChild?.getBoundingClientRect();

            if (box) {
                onChange(Math.round(Math.min(100, Math.max(0, (event.clientX - box.left) / box.width * 100))));
            }
        } else {
            pane.scrollLeft = point.x - event.clientX;
            pane.scrollTop = point.y - event.clientY;
            sync(pane);
        }
    }

    return (
        <div ref={stage} className={styles.stage}>
            <div className={styles.labels}>
                <span>{dual ? 'Baseline' : mode === 'diff' ? 'Diff · changed pixels in red' : mode === 'baseline' ? 'Baseline' : 'Current'}</span>

                {!!regions.length && <button onClick={jump}>{`Next change  ↓  ${region + 1}/${regions.length}`}</button>}

                {dual && <span>Current</span>}
            </div>

            {failed && <div role="alert">One of the screenshots is unavailable.</div>}

            <div className={styles.panes}>
                {panels.map((src, index) => (
                    <div
                        className={styles.pane}
                        data-pane=""
                        key={index}
                        onScroll={event => sync(event.currentTarget)}
                        onPointerDown={event => {
                            if (event.button !== 0 || event.pointerType === 'touch') {
                                return;
                            }

                            const pane = event.currentTarget;
                            pane.setPointerCapture(event.pointerId);
                            drag.current = {
                                x: pane.scrollLeft + event.clientX,
                                y: pane.scrollTop + event.clientY,
                                split: event.target instanceof HTMLElement && event.target.hasAttribute('data-divider'),
                            };
                        }}
                        onPointerMove={move}
                        onLostPointerCapture={() => {
                            drag.current = null;
                        }}
                    >
                        <div className={styles.frame} style={{ width: zoom + '%', aspectRatio: aspect ? '1 / ' + aspect : undefined }}>
                            <img
                                onLoad={event => measure(event.currentTarget)}
                                src={src}
                                draggable={false}
                                onError={() => setFailed(true)}
                                alt={src === before ? 'Baseline' : src === diff ? 'Diff' : 'Current'}
                            />

                            {layered && (
                                <img
                                    onLoad={event => measure(event.currentTarget)}
                                    src={after}
                                    draggable={false}
                                    alt="Current"
                                    onError={() => setFailed(true)}
                                    style={split ? { clipPath: `inset(0 0 0 ${value}%)` } : { opacity: value / 100 }}
                                />
                            )}

                            {split && <div className={styles.divider} data-divider="" style={{ left: value + '%' }} />}

                            {region >= 0 && <div className={styles.marker} style={{ top: regions[region] * 100 + '%' }} />}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
