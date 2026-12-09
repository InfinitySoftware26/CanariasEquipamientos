import { createDataSource } from "./data-source";
import { CanariasCanonicalBaseline1790035200000 } from "./baseline-migrations/CanariasCanonicalBaseline1790035200000";

const baselineDataSource = createDataSource([]);
baselineDataSource.setOptions({
  migrations: [CanariasCanonicalBaseline1790035200000],
});

export default baselineDataSource;
