import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../contexts/AuthContext";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../lib/firebase";
import XPCard from "../dashboard/XPCard";
import {
  HiOutlineViewGrid,
  HiOutlineChartBar,
  HiOutlineStar,
  HiOutlineUser,
  HiOutlineCog,
  HiOutlineLogout,
  HiOutlineX,
  HiOutlineLightBulb,
} from "react-icons/hi";

const links = [
  { to: "/dashboard", icon: HiOutlineViewGrid, label: "Dashboard" },
  { to: "/analytics", icon: HiOutlineChartBar, label: "Analytics" },
  { to: "/brain", icon: HiOutlineLightBulb, label: "Project Brain" },
  { to: "/rewards", icon: HiOutlineStar, label: "Rewards" },
  { to: "/profile", icon: HiOutlineUser, label: "Profile" },
  { to: "/settings", icon: HiOutlineCog, label: "Settings" },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    if (!user) return;

    // Set up real-time listener for the user's rewards document
    const docRef = doc(db, "rewards", user.uid);
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setXp(data.xp || 0);
          setLevel(data.level || 1);
        }
      },
      (error) => {
        console.error("Error listening to rewards document:", error);
      },
    );

    return () => unsubscribe();
  }, [user]);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <motion.aside
        initial={false}
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        } lg:static lg:z-auto`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-lg">M</span>
            </div>
            <span className="text-lg font-bold text-slate-800">
              Mind<span className="gradient-text">Forge</span>
            </span>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100"
          >
            <HiOutlineX className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-primary-50 text-primary-700 shadow-sm"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <link.icon
                    className={`w-5 h-5 ${isActive ? "text-primary-600" : "text-slate-400"}`}
                  />
                  {link.label}
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-indicator"
                      className="ml-auto w-1.5 h-1.5 bg-primary-500 rounded-full"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-accent-400 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-semibold">
                {(user?.name || user?.email)?.[0]?.toUpperCase() || "U"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {user?.name || "User"}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {user?.email || ""}
              </p>
            </div>
          </div>

          <XPCard xp={xp} />

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <HiOutlineLogout className="w-4 h-4" /> Log out
          </button>
        </div>
      </motion.aside>
    </>
  );
}
