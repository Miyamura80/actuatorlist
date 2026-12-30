// Backend tests check the server's own HTML. Without this, a frontend/dist left
// by a local build would put its prerendered pages into that HTML and results
// would differ from CI, which has no build. Tests that need built files set
// their own DIST_DIR.
process.env.DIST_DIR ??= `${import.meta.dir}/no-frontend-build`;
