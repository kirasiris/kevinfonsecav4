import { use } from "react";

const isThenable = (value) => typeof value?.then === "function";

export const useResolved = (value) => (isThenable(value) ? use(value) : value);
