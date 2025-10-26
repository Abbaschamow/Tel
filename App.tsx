
import React, { useState, useEffect, useCallback, useMemo } from 'react';

// Firebase is loaded from index.html, so we use the global `firebase` object.
// We declare it here to satisfy TypeScript.
declare const firebase: any;

// --- TYPE DEFINITIONS ---
interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

interface UserData {
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  score: number;
  energy: number;
  maxEnergy: number;
  tapsPerClick: number;
  energyRegenRate: number; // per second
  lastLogin: any; // Firebase Timestamp
  isAdmin?: boolean;
}

interface Upgrade {
  id: string;
  name: string;
  description: string;
  level: number;
  cost: number;
  action: (data: UserData) => UserData;
}


// --- SVG ICONS ---
const GemIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
  </svg>
);

const EnergyIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.25c.41 0 .75.34.75.75v1.5a.75.75 0 01-1.5 0v-1.5c0-.41.34-.75.75-.75zM7.5 4.04a.75.75 0 00-1.06 1.06l1.062 1.062a.75.75 0 001.06-1.06L7.5 4.039zM4.04 7.5a.75.75 0 00-1.06-1.06L1.917 7.502a.75.75 0 001.06 1.06l1.062-1.062zM2.25 12c0-.41.34-.75.75-.75h1.5a.75.75 0 010 1.5h-1.5a.75.75 0 01-.75-.75zM4.04 16.5a.75.75 0 00-1.06 1.06l1.062 1.062a.75.75 0 101.06-1.06L4.039 16.5zM7.5 19.96a.75.75 0 00-1.06-1.06l-1.062 1.062a.75.75 0 101.06 1.06l1.062-1.062zM12 21.75c-.41 0-.75-.34-.75-.75v-1.5a.75.75 0 011.5 0v1.5c0 .41-.34.75-.75.75zM16.5 19.96a.75.75 0 001.06-1.06l-1.062-1.062a.75.75 0 00-1.06 1.06l1.062 1.062zM19.96 16.5a.75.75 0 001.06 1.06l1.062-1.062a.75.75 0 00-1.06-1.06l-1.062 1.062zM21.75 12c0 .41-.34.75-.75.75h-1.5a.75.75 0 010-1.5h1.5a.75.75 0 01.75.75zM16.5 4.04a.75.75 0 001.06 1.06l1.062-1.062a.75.75 0 00-1.06-1.06L16.5 4.039zM12 7a5 5 0 100 10 5 5 0 000-10z" />
  </svg>
);

const LogoutIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
    </svg>
);


// --- CONSTANTS ---
// IMPORTANT: Replace with a real user UID from your Firebase Authentication to assign an admin.
const ADMIN_UID = "REPLACE_WITH_YOUR_ADMIN_FIREBASE_UID";

const INITIAL_USER_DATA: Omit<UserData, 'email' | 'displayName' | 'photoURL' | 'lastLogin'> = {
  score: 0,
  energy: 500,
  maxEnergy: 500,
  tapsPerClick: 1,
  energyRegenRate: 1,
  isAdmin: false,
};

// --- HELPER COMPONENTS (defined inside App.tsx to keep file count low) ---

const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center h-screen w-screen bg-gray-100 dark:bg-gray-900">
    <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-blue-500"></div>
  </div>
);

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={`bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 ${className}`}>
    {children}
  </div>
);


// --- LOGIN PAGE ---

const LoginPage: React.FC = () => {
  const signInWithGoogle = async () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
      await firebase.auth().signInWithPopup(provider);
    } catch (error) {
      console.error("Error signing in with Google: ", error);
      alert("Failed to sign in. Check console for details.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 p-4">
      <Card className="text-center w-full max-w-sm">
        <GemIcon className="w-24 h-24 text-blue-500 mx-auto mb-4" />
        <h1 className="text-4xl font-bold mb-2">Gem Miner</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">Tap your way to riches. Inspired by Telegram mining games.</p>
        <button
          onClick={signInWithGoogle}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center"
        >
          <svg className="w-6 h-6 mr-2" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/><path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/><path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/><path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C42.022,36.21,44,30.561,44,24C44,22.659,43.862,21.35,43.611,20.083z"/></svg>
          Sign In with Google
        </button>
      </Card>
    </div>
  );
};


// --- USER PAGE ---

const UserPage: React.FC<{ user: User }> = ({ user }) => {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [clickEffects, setClickEffects] = useState<{ id: number; x: number; y: number }[]>([]);
  const db = useMemo(() => firebase.firestore(), []);
  
  const upgrades: Upgrade[] = useMemo(() => [
    { id: 'tap', name: 'Tap Power', description: 'Increase gems per tap', level: userData?.tapsPerClick ?? 1, cost: Math.floor(100 * Math.pow(1.5, (userData?.tapsPerClick ?? 1) - 1)),
      action: (data) => ({...data, tapsPerClick: data.tapsPerClick + 1})},
    { id: 'energy_cap', name: 'Energy Limit', description: 'Increase max energy', level: (userData?.maxEnergy ?? 500) / 500, cost: Math.floor(200 * Math.pow(1.8, ((userData?.maxEnergy ?? 500) / 500) - 1)),
      action: (data) => ({...data, maxEnergy: data.maxEnergy + 250})},
    { id: 'regen', name: 'Energy Regen', description: 'Increase energy regen rate', level: userData?.energyRegenRate ?? 1, cost: Math.floor(300 * Math.pow(2, (userData?.energyRegenRate ?? 1) - 1)),
      action: (data) => ({...data, energyRegenRate: data.energyRegenRate + 1})},
  ], [userData]);
  
  // Fetch/Create user data
  useEffect(() => {
    const userRef = db.collection('users').doc(user.uid);
    const unsubscribe = userRef.onSnapshot(doc => {
      if (doc.exists) {
        setUserData(doc.data() as UserData);
      } else {
        const newUserData: UserData = {
          ...INITIAL_USER_DATA,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
          isAdmin: user.uid === ADMIN_UID,
        };
        userRef.set(newUserData);
        setUserData(newUserData);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user.uid, user.email, user.displayName, user.photoURL, db]);

  // Energy regeneration
  useEffect(() => {
    if (!userData) return;
    const interval = setInterval(() => {
        setUserData(prev => {
            if (!prev || prev.energy >= prev.maxEnergy) return prev;
            const newEnergy = Math.min(prev.maxEnergy, prev.energy + prev.energyRegenRate);
            // Batch updates to Firestore in a separate effect or function to reduce writes
            return {...prev, energy: newEnergy};
        });
    }, 1000);

    return () => clearInterval(interval);
  }, [userData?.maxEnergy, userData?.energyRegenRate]);
  
  // Persist energy updates periodically
  useEffect(() => {
      if(!userData) return;
      const interval = setInterval(() => {
        const userRef = db.collection('users').doc(user.uid);
        userRef.update({ energy: userData.energy });
      }, 5000); // Update every 5 seconds
      
      return () => clearInterval(interval);
  }, [userData?.energy, user.uid, db]);


  const handleMineClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (!userData || userData.energy < userData.tapsPerClick) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newEffect = { id: Date.now(), x, y };
    setClickEffects(prev => [...prev, newEffect]);
    setTimeout(() => {
      setClickEffects(prev => prev.filter(effect => effect.id !== newEffect.id));
    }, 1000);
    
    const userRef = db.collection('users').doc(user.uid);
    userRef.update({
        score: firebase.firestore.FieldValue.increment(userData.tapsPerClick),
        energy: firebase.firestore.FieldValue.increment(-userData.tapsPerClick),
    });
  }, [userData, user.uid, db]);

  const handleUpgrade = useCallback((upgrade: Upgrade) => {
    if(!userData || userData.score < upgrade.cost) {
      alert("Not enough gems!");
      return;
    }
    
    const userRef = db.collection('users').doc(user.uid);
    const updatedData = upgrade.action(userData);
    
    userRef.update({
        ...updatedData,
        score: firebase.firestore.FieldValue.increment(-upgrade.cost),
    });
  }, [userData, user.uid, db]);

  const handleSignOut = () => {
    firebase.auth().signOut();
  };

  if (loading || !userData) {
    return <LoadingSpinner />;
  }

  const energyPercentage = (userData.energy / userData.maxEnergy) * 100;

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 flex flex-col items-center justify-between p-4 font-mono">
      <header className="w-full max-w-lg flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <img src={userData.photoURL || `https://i.pravatar.cc/150?u=${user.uid}`} alt="avatar" className="w-12 h-12 rounded-full border-2 border-blue-400" />
          <div>
            <h2 className="font-bold text-lg">{userData.displayName}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Gem Collector</p>
          </div>
        </div>
        <button onClick={handleSignOut} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition">
            <LogoutIcon className="w-6 h-6"/>
        </button>
      </header>

      <main className="flex flex-col items-center w-full max-w-lg">
        <Card className="w-full text-center mb-6">
          <p className="text-gray-500 dark:text-gray-400">Your Gems</p>
          <div className="flex items-center justify-center space-x-2">
            <GemIcon className="w-8 h-8 text-blue-400" />
            <h1 className="text-5xl font-bold">{Math.floor(userData.score).toLocaleString()}</h1>
          </div>
        </Card>

        <div className="relative w-full flex justify-center mb-6">
            <button 
                onClick={handleMineClick} 
                className="relative w-64 h-64 md:w-80 md:h-80 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full shadow-2xl active:transform active:scale-95 transition-transform duration-150 focus:outline-none overflow-hidden"
                disabled={userData.energy < userData.tapsPerClick}
            >
                <div className="absolute inset-0 flex items-center justify-center">
                    <GemIcon className="w-32 h-32 text-white opacity-80" />
                </div>
                {clickEffects.map(effect => (
                  <span key={effect.id} className="absolute text-white font-bold text-2xl animate-ping-fade-out" style={{ left: effect.x, top: effect.y, transform: 'translate(-50%, -50%)' }}>
                    +{userData.tapsPerClick}
                  </span>
                ))}
            </button>
        </div>
        
        <Card className="w-full">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                    <EnergyIcon className="w-6 h-6 text-yellow-400" />
                    <span className="font-bold">Energy</span>
                </div>
                <span className="font-bold">{Math.floor(userData.energy)} / {userData.maxEnergy}</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                <div className="bg-gradient-to-r from-yellow-400 to-orange-500 h-4 rounded-full" style={{ width: `${energyPercentage}%` }}></div>
            </div>
        </Card>
      </main>

      <footer className="w-full max-w-lg">
        <Card>
            <h3 className="text-lg font-bold mb-4 text-center">Upgrades</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {upgrades.map(upgrade => (
                    <button key={upgrade.id} onClick={() => handleUpgrade(upgrade)} 
                        className="flex flex-col items-center p-4 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={userData.score < upgrade.cost}
                    >
                        <span className="text-xl font-bold">{upgrade.name}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400 mb-2">Lvl {upgrade.level}</span>
                        <div className="flex items-center space-x-1">
                            <GemIcon className="w-4 h-4 text-blue-400" />
                            <span className="font-semibold">{upgrade.cost.toLocaleString()}</span>
                        </div>
                    </button>
                ))}
            </div>
        </Card>
      </footer>
    </div>
  );
};


// --- ADMIN PANEL ---

const AdminPanel: React.FC = () => {
    const [users, setUsers] = useState<({id: string} & UserData)[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const db = firebase.firestore();
        const unsubscribe = db.collection('users').orderBy('score', 'desc').onSnapshot(snapshot => {
            const usersList = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data() as UserData
            }));
            setUsers(usersList);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const handleSignOut = () => {
        firebase.auth().signOut();
    };

    if (loading) {
        return <LoadingSpinner />;
    }

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
                    <button onClick={handleSignOut} className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg transition">
                        <LogoutIcon className="w-5 h-5"/>
                        <span>Sign Out</span>
                    </button>
                </header>

                <Card className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">User</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Score</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Energy</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Tap Power</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {users.map(user => (
                                <tr key={user.id}>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0 h-10 w-10">
                                                <img className="h-10 w-10 rounded-full" src={user.photoURL || `https://i.pravatar.cc/150?u=${user.id}`} alt="" />
                                            </div>
                                            <div className="ml-4">
                                                <div className="text-sm font-medium text-gray-900 dark:text-white">{user.displayName}</div>
                                                <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{Math.floor(user.score).toLocaleString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{Math.floor(user.energy)} / {user.maxEnergy}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{user.tapsPerClick}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            </div>
        </div>
    );
};


// --- MAIN APP COMPONENT ---

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  
  useEffect(() => {
    const auth = firebase.auth();
    const unsubscribe = auth.onAuthStateChanged(authUser => {
      if (authUser) {
        setUser({
          uid: authUser.uid,
          email: authUser.email,
          displayName: authUser.displayName,
          photoURL: authUser.photoURL,
        });
        setIsAdmin(authUser.uid === ADMIN_UID);
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }
  
  if (!user) {
    return <LoginPage />;
  }

  return isAdmin ? <AdminPanel /> : <UserPage user={user} />;
}

export default App;
