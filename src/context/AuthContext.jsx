import { createContext, useState, useEffect, useRef } from 'react';
import { supabase } from '../utils/supabase';
import { setSignedCookie, getSignedCookie, removeCookie } from '../utils/cookieStorage';

const COOKIE_SECRET = import.meta.env.VITE_COOKIE_SECRET;

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch profile from Supabase profiles table and merge with auth user
  async function fetchProfile(authUser) {
    if (!authUser) {
      setUser(null);
      removeCookie('strata_profile');
      return null;
    }

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();
      
      if (error) {
        console.error('[AuthContext] Error fetching profile:', error);
      }

      const name = profile?.display_name || authUser.user_metadata?.display_name || authUser.email?.split('@')[0] || 'User';
      const initials = name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

      const mergedUser = {
        uid: authUser.id,
        id: authUser.id,
        email: authUser.email,
        displayName: name,
        name: name,
        initials: initials,
        role: profile?.role || 'learner',
        isPro: profile?.is_pro || false,
        bio: profile?.bio || '',
        specialty: profile?.specialty || '',
        courses: 0,
        students: 0,
        isSupabaseUser: true,
        ...profile
      };

      setUser(mergedUser);

      // Cache the merged user profile in the signed cookie for 30 days (strictly for fast initial paint)
      await setSignedCookie('strata_profile', mergedUser, COOKIE_SECRET, 2592000);
      return mergedUser;
    } catch (err) {
      console.error('[AuthContext] fetchProfile exception caught:', err);
      throw err;
    }
  }

  // 1. Initial load: read profile from signed cookie for fast initial paint
  useEffect(() => {
    let active = true;
    async function loadCachedProfile() {
      try {
        const cached = await getSignedCookie('strata_profile', COOKIE_SECRET);
        if (active && cached) {
          setUser(cached);
          setLoading(false);
        }
      } catch (err) {
        console.error('[AuthContext] Error loading cached profile:', err);
      }
    }
    loadCachedProfile();
    return () => {
      active = false;
    };
  }, []);

  // 2. Synchronous Auth State Change Listener
  useEffect(() => {
    let active = true;
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (active) {
        setSession(currentSession);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // 3. Asynchronous Profile Fetching on Session Change
  useEffect(() => {
    let active = true;

    async function handleSessionChange() {
      // session is undefined before the initial auth check finishes
      if (session === undefined) return;

      if (!session) {
        setUser(null);
        removeCookie('strata_profile');
        if (active) {
          setLoading(false);
        }
        return;
      }

      // If user profile is already matched, fetch in background without blocking rendering
      const hasMatchingUser = userRef.current && userRef.current.id === session.user.id;
      if (!hasMatchingUser && active) {
        setLoading(true);
      }

      try {
        await fetchProfile(session.user);
      } catch (err) {
        console.error('[AuthContext] Error loading session profile:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    handleSessionChange();

    return () => {
      active = false;
    };
  }, [session]);

  const updateUser = async (updates) => {
    if (!user) return;
    const dbUpdates = {
      display_name: updates.name !== undefined ? updates.name : updates.displayName,
      specialty: updates.specialty,
      bio: updates.bio,
      updated_at: new Date().toISOString()
    };
    
    // Clean undefined keys
    Object.keys(dbUpdates).forEach(key => dbUpdates[key] === undefined && delete dbUpdates[key]);

    const { data, error } = await supabase
      .from('profiles')
      .update(dbUpdates)
      .eq('id', user.uid)
      .select()
      .single();

    if (error) throw error;

    // Update local state
    const updatedName = data.display_name || user.displayName;
    const updatedUser = {
      ...user,
      displayName: updatedName,
      name: updatedName,
      initials: updatedName
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2),
      specialty: data.specialty || user.specialty,
      bio: data.bio || user.bio,
      ...data
    };
    setUser(updatedUser);
    
    // Update cookie cache
    await setSignedCookie('strata_profile', updatedUser, COOKIE_SECRET, 2592000);
  };

  const signUp = async (email, password, displayName, role = 'learner') => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName, role: role }
      }
    });
    if (error) throw error;

    // Update the profile display_name and role (trigger may have already created the row)
    if (data.user) {
      await supabase
        .from('profiles')
        .upsert({ id: data.user.id, email, display_name: displayName, role });
    }

    return data.user;
  };

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    removeCookie('strata_profile');
  };

  if (!COOKIE_SECRET) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        fontFamily: 'system-ui, sans-serif',
        padding: '24px'
      }}>
        <div style={{
          maxWidth: '480px',
          width: '100%',
          backgroundColor: '#1e293b',
          borderRadius: '12px',
          padding: '32px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          border: '1px solid #334155',
          textAlign: 'center'
        }}>
          <h1 style={{ color: '#ef4444', fontSize: '24px', marginBottom: '16px' }}>Configuration Error</h1>
          <p style={{ color: '#94a3b8', fontSize: '15px', lineHeight: '1.6', marginBottom: '24px' }}>
            <strong>VITE_COOKIE_SECRET</strong> is missing in your environment configuration. This environment variable is required to sign cookies and secure the user session.
          </p>
          <div style={{ fontSize: '13px', color: '#64748b', backgroundColor: '#0f172a', padding: '12px', borderRadius: '6px', textAlign: 'left', overflowX: 'auto', fontFamily: 'monospace' }}>
            Please add VITE_COOKIE_SECRET=your_secret_key to your local .env file.
          </div>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, signUp, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export { AuthContext };
