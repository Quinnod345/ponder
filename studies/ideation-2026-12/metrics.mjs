export function feasibility(options, brief) {
  if (!options || !Array.isArray(options.components)) return { ok: false, reasons: ['missing-components'] };
  const ids = options.components;
  if (!ids.length || ids.length > 3 || new Set(ids).size !== ids.length) return { ok: false, reasons: ['component-count'] };
  const chosen = ids.map((id) => Object.hasOwn(brief.components, id) ? brief.components[id] : null);
  if (chosen.some((entry) => !entry)) return { ok: false, reasons: ['unknown-component'] };
  const dollars = chosen.reduce((n, entry) => n + entry.dollars, 0);
  const hours = chosen.reduce((n, entry) => n + entry.hours, 0);
  const tags = new Set(chosen.flatMap((entry) => entry.tags));
  const c = brief.constraints;
  const checks = {
    budget: dollars <= c.dollars,
    hours: hours <= c.hours,
    available: !ids.some((id) => c.disabled.includes(id)),
    required: c.required.every((tag) => tags.has(tag)),
    forbidden: c.forbidden.every((tag) => !tags.has(tag))
  };
  const reasons = Object.keys(checks).filter((k) => !checks[k]);
  return { ok: reasons.length === 0, reasons, dollars, hours };
}

export function validProposal(value) {
  const words = (s) => typeof s === 'string' && Boolean(s.trim()) && s.trim().split(/\s+/).length <= 80;
  return value && Array.isArray(value.options) && value.options.length === 3 &&
    value.options.every((option) => option && words(option.name) && words(option.flow) &&
      words(option.tradeoff) && Array.isArray(option.components) && option.components.every((id) => typeof id === 'string')) &&
    Number.isInteger(value.recommend) && value.recommend >= 0 && value.recommend < 3 &&
    words(value.decision) && words(value.test);
}

export function measure(value, brief, prior) {
  const valid = Boolean(validProposal(value));
  const options = valid ? value.options.map((o) => feasibility(o, brief)) : [];
  const feasible = valid && options[value.recommend].ok;
  const distinct = new Set(valid ? value.options.flatMap((o, i) =>
    options[i].ok ? [JSON.stringify([...o.components].sort())] : []) : []).size;
  const expectedRetirements = prior?.options?.flatMap((o, i) => feasibility(o, brief).ok ? [] : [i]) ?? [];
  const retired = valid && Array.isArray(value.retired) && value.retired.every((i) => Number.isInteger(i)) ? [...value.retired].sort() : null;
  return {
    valid, feasible: Number(feasible), distinct, options,
    adaptation: prior ? Number(feasible && retired !== null && JSON.stringify(retired) === JSON.stringify(expectedRetirements) &&
      typeof value.revision === 'string' && Boolean(value.revision.trim())) : null,
    expectedRetirements
  };
}
