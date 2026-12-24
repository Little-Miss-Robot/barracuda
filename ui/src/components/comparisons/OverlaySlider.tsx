import { useState } from 'react';
import { Group, Slider, Text } from '@mantine/core';

export function OverlaySlider({ split, value, onChange }: { split: boolean; value: number; onChange: (value: number) => void }) {
    const [drag, setDrag] = useState(false);

    return (
        <Group
            wrap="nowrap"
            gap="xs"
            flex={1}
            miw={200}
            maw={360}
        >
            <Text size="xs">{split ? 'Split' : 'Opacity'}</Text>

            <Slider
                flex={1}
                thumbLabel={split ? 'Split position' : 'Current image opacity'}
                value={value}
                onChange={next => {
                    setDrag(true); onChange(next);
                }}
                onChangeEnd={() => setDrag(false)}
                labelAlwaysOn={drag}
            />

            <Text size="xs" w={36} ta="right">{value + '%'}</Text>
        </Group>
    );
}
