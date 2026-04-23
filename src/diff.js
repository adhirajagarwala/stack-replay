export function diffSnapshots(left, right) {
  const changes = [];
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);

  for (const key of keys) {
    const leftValue = JSON.stringify(left[key]);
    const rightValue = JSON.stringify(right[key]);
    if (leftValue !== rightValue) {
      changes.push({ key, left: left[key], right: right[key] });
    }
  }

  return {
    changed: changes.length > 0,
    changes
  };
}
