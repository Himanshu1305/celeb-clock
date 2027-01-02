import { Link } from '@/components/seo/CanonicalLink';
import { useSiteLang } from '@/lib/lang/pref';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocation } from 'react-router-dom';
import { t, uiLangOf } from '@/lib/lang/chrome';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { Crown, LogOut, User, Shield, ArrowRight } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const AuthNav = () => {
  const { user, profile, signOut, isPremium } = useAuth();
  const { isAdmin } = useIsAdmin(user?.id);
  const lang = useSiteLang(); // Dec 2026: the remembered language, not only the URL's

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <LanguageToggle />
        <Link to="/auth/">
          {/* Navy site-header forces white text; the default shadcn outline button
              uses an ivory bg-background → white-on-ivory (invisible). Make it
              readable on the navy bar (a11y: color-contrast). */}
          <Button
            variant="outline"
            size="sm"
            className="bg-transparent border-white/50 text-white hover:bg-white/10 hover:text-white"
          >
            {t('Sign In', lang)}
          </Button>
        </Link>
        {/* Dec 2026 audit: on phones the header wrapped to two rows (~110px); "Join Free"
            stays on wider screens, Sign In (which also offers sign-up) stays everywhere. */}
        <Link to="/auth/?signup=true" className="hidden sm:inline-flex">
          <Button size="sm" className="gap-1">
            {t('Join Free', lang)}
            <ArrowRight className="w-3 h-3" />
          </Button>
        </Link>
      </div>
    );
  }

  const initials = profile?.name 
    ? profile.name.split(' ').map(n => n[0]).join('').toUpperCase()
    : user.email?.[0]?.toUpperCase() || 'U';

  return (
    <div className="flex items-center gap-2">
    {/* Jan 2027: signed-in readers had no language menu at all. */}
    <LanguageToggle />
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">
              {profile?.name || 'User'}
            </p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
            <div className="flex items-center gap-2 mt-1">
              {isPremium ? (
                <Badge variant="secondary" className="text-xs">
                  <Crown className="w-3 h-3 mr-1" />
                  Premium
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs">
                  Free
                </Badge>
              )}
              {isAdmin && (
                <Badge variant="destructive" className="text-xs">
                  <Shield className="w-3 h-3 mr-1" />
                  Admin
                </Badge>
              )}
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile/" className="cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/admin/" className="cursor-pointer">
              <Shield className="mr-2 h-4 w-4" />
              <span>Admin Dashboard</span>
            </Link>
          </DropdownMenuItem>
        )}
        {!isPremium && (
          <DropdownMenuItem asChild>
            <Link to="/upgrade/" className="cursor-pointer">
              <Crown className="mr-2 h-4 w-4" />
              <span>Upgrade to Premium</span>
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          className="cursor-pointer text-destructive focus:text-destructive"
          onClick={() => signOut()}
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </div>
  );
};
