import { thinned } from "./thin.js";
onmessage = ({ data }) => thinned(data).then((lists) => postMessage(lists), (error) => postMessage({ error: `${error?.message ?? error}` }));
