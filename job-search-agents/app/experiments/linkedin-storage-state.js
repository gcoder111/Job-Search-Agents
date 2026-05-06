import { main } from "./portal-storage-state.js";

main(["linkedin", ...process.argv.slice(2)]).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
