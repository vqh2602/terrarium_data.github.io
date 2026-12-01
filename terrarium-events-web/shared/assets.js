// Include historical rewards: their IDs can differ from today's event configuration.
export function stateAssetIds(event, state) {
  return [...new Set([
    ...(event.rewardIds || []),
    ...(state?.harvest?.requirements?.map(r => r.plantId) || []),
    ...(state?.harvest?.rewards?.map(r => r.id) || []),
    ...(state?.wallet?.map(w => w.id) || []),
    ...(state?.pending?.map(p => p.rewardId) || []),
    ...(state?.monthlyRewards?.map(r => r.rewardId) || []),
    ...Object.values(state?.round?.revealed || {}).map(id => event.tileRewards?.[id]?.rewardId || id),
    ...(state?.lastSpin?.symbols || [])
  ].filter(id => typeof id === 'string' && id !== '7'))];
}

export async function resolveStateAssets(event, state, assets, resolve) {
  const missing = stateAssetIds(event, state).filter(id => !(id in assets));
  if (!missing.length) return assets;
  const resolved = await resolve(missing);
  return resolved && typeof resolved === 'object' ? { ...assets, ...resolved } : assets;
}
