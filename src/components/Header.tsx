import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Leaf, Settings, LogOut, User, Package, Menu, Crown, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NotificationsDropdown } from '@/components/NotificationsDropdown';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { PremiumBadge } from '@/components/PremiumBadge';
import { UsageIndicator } from '@/components/UsageIndicator';

export function Header() {
  const { user, signOut } = useAuth();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast.error('Failed to sign out');
    } else {
      toast.success('Signed out successfully');
    }
    setMobileMenuOpen(false);
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const MobileNavContent = () => (
    <div className="flex flex-col gap-4 pt-4">
      {user ? (
        <>
          <div className="px-2 py-3 border-b border-border">
            <p className="text-sm text-muted-foreground">Signed in as</p>
            <p className="text-sm font-medium text-foreground truncate">
              {user.email}
            </p>
          </div>
          <div className="px-2 py-2">
            <UsageIndicator />
          </div>
          <Link to="/inventory" onClick={closeMobileMenu}>
            <Button variant="ghost" className="w-full justify-start gap-3">
              <Package className="w-5 h-5" />
              Inventory
            </Button>
          </Link>
          <Link to="/settings" onClick={closeMobileMenu}>
            <Button variant="ghost" className="w-full justify-start gap-3">
              <Settings className="w-5 h-5" />
              Settings
            </Button>
          </Link>
          <div className="px-2 pt-2">
            <PremiumBadge variant="button" />
          </div>
          <Button 
            variant="ghost" 
            className="w-full justify-start gap-3 text-destructive hover:text-destructive"
            onClick={handleSignOut}
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </Button>
        </>
      ) : (
        <Link to="/auth" onClick={closeMobileMenu}>
          <Button variant="default" className="w-full">
            Sign In
          </Button>
        </Link>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="p-2 rounded-xl gradient-fresh">
            <Leaf className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold text-foreground">
            Fresh<span className="text-gradient-fresh">Track</span>
          </span>
        </Link>
        {/* Desktop Navigation */}
        <div className="flex items-center gap-2">
          <Link to="/download" className="btn btn--primary btn--sm max-sm:hidden">
            <Download className="w-4 h-4 mr-2" />
            Download
          </Link>
          
          {/* Original desktop nav content */}
          {!isMobile && (
            <>
            {user && <PremiumBadge variant="compact" />}
            {user && (
              <Link to="/inventory">
                <Button variant="ghost" size="icon">
                  <Package className="w-5 h-5" />
                </Button>
              </Link>
            )}
            {user && <NotificationsDropdown />}
            
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <User className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-popover border border-border">
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium text-foreground truncate">
                      {user.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <Link to="/settings">
                    <DropdownMenuItem>
                      <Settings className="w-4 h-4 mr-2" />
                      Settings
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/auth">
                <Button variant="default" size="sm">
                  Sign In
                </Button>
              </Link>
            )}
            </>
          )}
        </div>

        {/* Mobile Navigation */}
        {isMobile && (
          <div className="flex items-center gap-2">
            {user && <NotificationsDropdown />}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 rounded-xl gradient-fresh">
                    <Leaf className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <span className="text-lg font-bold text-foreground">
                    Fresh<span className="text-gradient-fresh">Track</span>
                  </span>
                </div>
                <MobileNavContent />
              </SheetContent>
            </Sheet>
          </div>
        )}
      </div>
    </header>
  );
}
