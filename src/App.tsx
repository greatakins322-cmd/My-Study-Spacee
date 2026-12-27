import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { OnboardingWizard, WelcomeScreen } from './components/OnboardingFlow';
import { BrandLogo } from './components/ui';
import { StudyProvider, useStudy } from './context/StudyContext';
import { HomeScreen } from './screens/HomeScreen';
import { AssistantScreen } from './screens/AssistantScreen';
import { LearnScreen } from './screens/LearnScreen';
import { CalendarScreen } from './screens/CalendarScreen';
import { FocusScreen } from './screens/FocusScreen';
import { HelpScreen } from './screens/HelpScreen';
import { TutorsView } from './screens/TutorsScreen';
import { CommunityScreen } from './screens/CommunityScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { AdminScreen } from './screens/AdminScreen';

function AppRouter() {
  const { authReady, firebaseUser, userDoc, loadingData, activeTab, subView, navigate } = useStudy();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FFFDFC] flex flex-col items-center justify-center p-6 gap-4">
        <BrandLogo className="h-20 w-auto" />
        <p className="text-sm text-[#77717D]">Loading My Study Space...</p>
      </div>
    );
  }

  if (!firebaseUser) {
    return <WelcomeScreen />;
  }

  if (loadingData && !userDoc) {
    return (
      <div className="min-h-screen bg-[#FFFDFC] flex flex-col items-center justify-center p-6 gap-4">
        <BrandLogo className="h-16 w-auto" />
        <p className="text-sm text-[#77717D]">Setting up your workspace...</p>
      </div>
    );
  }

  if (!userDoc || !userDoc.onboardingCompleted) {
    return <OnboardingWizard onComplete={() => navigate('home', 'main')} />;
  }

  const renderScreen = () => {
    if (subView === 'assistant') return <AssistantScreen />;
    if (subView === 'calendar') return <CalendarScreen />;
    if (subView === 'focus') return <FocusScreen />;
    if (subView === 'profile') return <ProfileScreen />;
    if (subView === 'notifications') return <NotificationsScreen />;
    if (subView === 'admin') return <AdminScreen />;
    if (subView === 'tutors' || subView === 'tutor_profile' || subView === 'book_session' || subView === 'experts') {
      return <TutorsView />;
    }
    if (subView === 'help_history') return <HelpScreen />;
    if (subView === 'group_detail' || subView === 'skillswap') return <CommunityScreen />;

    switch (activeTab) {
      case 'home':
        return <HomeScreen />;
      case 'learn':
        return <LearnScreen />;
      case 'help':
        return <HelpScreen />;
      case 'community':
        return <CommunityScreen />;
      case 'progress':
        return <ProgressScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return <AppShell>{renderScreen()}</AppShell>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudyProvider>
        <AppRouter />
      </StudyProvider>
    </ErrorBoundary>
  );
}
