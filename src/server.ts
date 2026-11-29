import app from "./app";
import { env } from "./config/env";

app.listen(env.PORT, () => {
  console.log(`EventHive server running on port ${env.PORT}`);
});

export default app;
