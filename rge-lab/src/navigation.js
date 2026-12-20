export function createNavigation({ nodes = [], edges = [] } = {}) {
  const graph = new Map(nodes.map(n => [n.id, n]))
  const links = new Map(nodes.map(n => [n.id, []]))
  for (const edge of edges) { links.get(edge.from)?.push(edge.to); links.get(edge.to)?.push(edge.from) }
  return {
    findPath(from, to) {
      if (!graph.has(from) || !graph.has(to)) return []
      const queue=[from], previous=new Map([[from,null]])
      while(queue.length){ const current=queue.shift(); if(current===to) break; for(const next of links.get(current)||[]){if(!previous.has(next)){previous.set(next,current);queue.push(next)}} }
      if(!previous.has(to)) return []
      const result=[]; for(let at=to;at!==null;at=previous.get(at)) result.unshift(graph.get(at)); return result
    }
  }
}
