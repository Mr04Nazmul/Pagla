export const second = new URLSearchParams(location.search).get('actor') === '2'
export const asset = lite => second ? (lite?'./Henley-lite.glb':'./Henley.glb') : (lite?'./Amar-lite.glb':'./Amar.glb')
