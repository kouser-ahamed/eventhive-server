import app from "./app";

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`EventHive server running on port ${PORT}`);
});

export default app;
