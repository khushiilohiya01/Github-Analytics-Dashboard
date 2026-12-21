import app from "./app.js";

const port = process.env.PORT || 5000;

app.listen(port, (error) => {
  // Express passes startup problems here, such as the port already being in use
  if (error) throw error;
  console.log(`Server running at http://localhost:${port}`);
});
