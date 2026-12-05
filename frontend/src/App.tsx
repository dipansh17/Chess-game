import { BrowserRouter,Route,Routes } from 'react-router-dom'
import './App.css'
import Game from "./screens/Game"
import Landing from './screens/Landing'
import Ludo from './screens/Ludo'
import SnakeLadder from './screens/SnakeLadder'
function App() {
  return (
    <div>
    <BrowserRouter basename="/Chess-game">
    <Routes>
      <Route path="/" element={<Landing/>}></Route>
      <Route path="/game" element={<Game/>}></Route>
      <Route path="/ludo" element={<Ludo/>}></Route>
      <Route path="/snake-ladder" element={<SnakeLadder/>}></Route>
   
       </Routes>
       </BrowserRouter>
    </div>
  )
}

export default App
