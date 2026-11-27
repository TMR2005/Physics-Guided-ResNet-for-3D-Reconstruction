const fmtInt = (x) => Math.round(x).toLocaleString();
const fmtFloat = (x) => x.toFixed(3);
const fmtPct = (x) => `${(x * 100).toFixed(1)}%`;
const fmtTime = (x) => {
  const m = Math.floor(x / 60);
  return m > 0 ? `${m}m ${Math.round(x % 60)}s` : `${x.toFixed(1)}s`;
};

function formatter(key) {
  if (key === "registration_rate") return fmtPct;
  if (key.startsWith("t_")) return fmtTime;
  if (key === "mean_reproj_error" || key === "mean_track_length") return fmtFloat;
  return fmtInt;
}

export default function MetricsPanel({ scene, current, onSelect }) {
  const variants = scene.variants;
  const defs = scene.metric_defs || [];
  const base = variants[0];
  return (
    <div className="panel-scroll">
      <p className="hint">
        Best value per row is highlighted (higher is better, except reprojection error and run time). The small
        percentage is the change relative to <b>{base.label}</b>.
      </p>
      <table className="metrics">
        <thead>
          <tr>
            <th>Metric</th>
            {variants.map((v) => (
              <th key={v.name} className={v.name === current ? "cur" : ""} onClick={() => onSelect(v.name)}>
                {v.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {defs.map((d) => {
            const vals = variants.map((v) => v.metrics[d.key]);
            const valid = vals.filter((x) => x !== null && x !== undefined);
            let best = null;
            if (d.better && valid.length > 1) best = d.better === "high" ? Math.max(...valid) : Math.min(...valid);
            const f = formatter(d.key);
            const b0 = vals[0];
            return (
              <tr key={d.key}>
                <td>{d.label}</td>
                {vals.map((x, i) => {
                  const none = x === null || x === undefined;
                  const delta = !none && b0 && i > 0 ? ((x - b0) / Math.abs(b0)) * 100 : null;
                  return (
                    <td key={variants[i].name} className={!none && x === best ? "best" : ""}>
                      {none ? "-" : f(x)}
                      {delta !== null && <span className="delta">{delta >= 0 ? "+" : ""}{delta.toFixed(0)}%</span>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
