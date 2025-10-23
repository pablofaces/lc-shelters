
import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerClose,
} from "@/components/ui/drawer";
import { useLocation } from "react-router-dom";

export function FloatingActionButton() {
  const [open, setOpen] = React.useState(false);
  const location = useLocation();
  
  // Define actions based on current route
  const getActions = () => {
    const path = location.pathname;
    
    if (path === '/assets' || path === '/') {
      return [
        { label: "Add Asset", href: "/add-asset", icon: <Plus className="h-4 w-4 mr-2" /> },
        { label: "Record Maintenance", href: "/maintenance/new", icon: <Plus className="h-4 w-4 mr-2" /> }
      ];
    }
    
    if (path.startsWith('/assets/')) {
      return [
        { label: "Add Document", href: "#", icon: <Plus className="h-4 w-4 mr-2" /> },
        { label: "Report Issue", href: "#", icon: <Plus className="h-4 w-4 mr-2" /> }
      ];
    }
    
    if (path === '/documents') {
      return [
        { label: "Upload Document", href: "#", icon: <Plus className="h-4 w-4 mr-2" /> }
      ];
    }
    
    if (path === '/partners') {
      return [
        { label: "Add Partner", href: "#", icon: <Plus className="h-4 w-4 mr-2" /> }
      ];
    }
    
    // Default actions
    return [
      { label: "Add Item", href: "#", icon: <Plus className="h-4 w-4 mr-2" /> }
    ];
  };
  
  const actions = getActions();
  
  return (
    <div className="fixed right-4 bottom-4 z-40 md:hidden">
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>
          <Button size="icon" className="h-14 w-14 rounded-full shadow-lg">
            <Plus className="h-6 w-6" />
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Actions</DrawerTitle>
          </DrawerHeader>
          <div className="px-4 py-2 space-y-2">
            {actions.map((action, i) => (
              <Button 
                key={i} 
                variant="secondary"
                className="w-full justify-start"
                onClick={() => {
                  setOpen(false);
                  // Handle navigation or action
                  if (action.href.startsWith('#')) {
                    // Handle in-page action
                  } else {
                    window.location.href = action.href;
                  }
                }}
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
            <DrawerClose asChild>
              <Button variant="ghost" className="w-full mt-2">Cancel</Button>
            </DrawerClose>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
