import React from "react";
import Navbar from "./Navbar"
import Search from "./Search"
import Chats from "./Chats"
import RandomMatch from "./RandomMatch"

const Sidebar = ({ onlineUsers, onlineCount }) => {
  return (
    <div className="sidebar">
      <Navbar onlineCount={onlineCount} />
      <Search/>
      <RandomMatch />
      <Chats onlineUsers={onlineUsers}/>
    </div>
  );
};

export default Sidebar;
