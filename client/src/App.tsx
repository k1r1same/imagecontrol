import Topbar from "./component/topbar";
import { Outlet } from "react-router-dom";

export default function App() {
  return (
    <>
      <Topbar />
      <Outlet />
    </>
  )
}