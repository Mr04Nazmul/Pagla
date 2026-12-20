import {woods} from "./nature.js"
import original from "./planting.json";
import plan from "./parcels.json";
export default woods(original
  .map((t) => {
    const p = plan.moved[t.id];
    return p ? { ...t, x: p[0], z: p[1] } : t;
  })
  .concat(plan.trees));
