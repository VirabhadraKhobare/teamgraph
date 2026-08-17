import "./path-visualizer.css";

/**
 * Renders a chain of names as a connected node path, like a transit map,
 * to make the "graph traversal" result visually literal rather than just
 * a list.
 */
export function PathVisualizer({ chain, hops }) {
  if (!chain || chain.length === 0) return null;

  const stepWidth = 168;
  const width = Math.max(stepWidth * (chain.length - 1) + 80, 240);
  const y = 44;

  return (
    <div className="path-viz">
      <svg
        viewBox={`0 0 ${width} 88`}
        width="100%"
        role="img"
        aria-label={`Collaboration path: ${chain.join(" to ")}`}
      >
        <line
          x1={40}
          y1={y}
          x2={width - 40}
          y2={y}
          stroke="var(--line)"
          strokeWidth="2"
        />
        {chain.map((name, i) => {
          const cx = 40 + i * stepWidth;
          const isEndpoint = i === 0 || i === chain.length - 1;
          return (
            <g key={i}>
              <circle
                cx={cx}
                cy={y}
                r={isEndpoint ? 9 : 6}
                fill={isEndpoint ? "var(--indigo)" : "var(--teal)"}
                stroke="var(--paper-raised)"
                strokeWidth="3"
              />
              <text
                x={cx}
                y={y - 20}
                textAnchor="middle"
                className="path-viz__label"
              >
                {name}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="path-viz__caption mono">
        {hops} hop{hops === 1 ? "" : "s"} of collaboration
      </p>
    </div>
  );
}
