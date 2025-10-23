import * as React from "react"
import { Link } from "react-router-dom"

export function Footer() {
  return (
    <footer className="w-full border-t border-gray-100 bg-white py-6">
      <div className="max-w-7xl mx-auto px-6 text-center">
        <p className="text-sm text-gray-400">
          © {new Date().getFullYear()} Faces Bus Shelter Portal. All rights reserved.
        </p>
        <Link 
          to="/privacy" 
          className="text-sm text-gray-400 hover:text-black transition-colors inline-block mt-2"
        >
          Privacy Policy
        </Link>
      </div>
    </footer>
  )
}
