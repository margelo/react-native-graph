import type {
  AnimatedLineGraphProps,
  LineGraphProps,
  StaticLineGraphProps,
} from '../index';

const points = [
  { value: 1, date: new Date('2026-01-01T00:00:00.000Z') },
  { value: 2, date: new Date('2026-01-02T00:00:00.000Z') },
];

function acceptLineGraphProps(props: LineGraphProps): LineGraphProps {
  return props;
}

describe('LineGraphProps', () => {
  it('defaults to the static graph when animated is omitted', () => {
    const props = acceptLineGraphProps({ points, color: '#4484B2' });

    expect(props.animated).toBeUndefined();
  });

  it('accepts animated renderer props with animated=true', () => {
    const props = acceptLineGraphProps({
      points,
      color: '#4484B2',
      animated: true,
      enablePanGesture: true,
    });

    expect(props.animated).toBe(true);
  });

  it('accepts props typed for one renderer', () => {
    const staticProps: StaticLineGraphProps = { points, color: '#4484B2' };
    const animatedProps: AnimatedLineGraphProps = {
      ...staticProps,
      enablePanGesture: true,
    };

    expect(acceptLineGraphProps(staticProps).animated).toBeUndefined();
    expect(
      acceptLineGraphProps({ animated: true, ...animatedProps }).animated
    ).toBe(true);
  });

  it('accepts curve only on the static renderer', () => {
    const props = acceptLineGraphProps({
      points,
      color: '#4484B2',
      curve: 'linear',
    });

    acceptLineGraphProps({
      points,
      color: '#4484B2',
      animated: true,
      // @ts-expect-error curve is not supported by the animated renderer
      curve: 'linear',
    });

    expect(props.animated).toBeUndefined();
  });

  it('accepts lineColors alongside color on both renderers', () => {
    const lineColors = ['#FF0000', '#00FF00', '#0000FF'];
    const staticProps = acceptLineGraphProps({
      points,
      color: '#4484B2',
      lineColors,
    });
    const animatedProps = acceptLineGraphProps({
      points,
      color: '#4484B2',
      lineColors,
      animated: true,
      gradientFillColors: ['#4484B25D', '#4484B200'],
    });

    expect(staticProps.lineColors).toBe(lineColors);
    expect(animatedProps.lineColors).toBe(lineColors);
    expect(animatedProps.color).toBe('#4484B2');
  });
});
