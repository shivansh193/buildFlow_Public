"use client"
import React, { useState, ChangeEvent, FC } from 'react';
import { ChevronRight, ChevronLeft, User as UserIcon, Mail, Lock, Briefcase, Target, Sparkles, Loader2 } from 'lucide-react'; // Renamed User to UserIcon to avoid conflict with Firebase User type

import { auth, db } from '../../lib/firebase'; // Your firebase config
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, User as FirebaseUser, AuthError } from 'firebase/auth';
import { doc, setDoc, FirestoreError } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

// Type Definitions

interface OptionType {
  value: string;
  label: string;
}

interface FormFieldProps {
  label: string;
  type?: 'text' | 'email' | 'password' | 'select' | 'textarea';
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  required?: boolean;
  options?: OptionType[];
  error?: string;
  disabled?: boolean;
}

const FormField: FC<FormFieldProps> = ({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  options = [],
  error,
  disabled = false,
}) => {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-slate-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {type === "select" ? (
        <select
          value={value}
          onChange={onChange}
          disabled={disabled}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-slate-900 transition-all duration-200 disabled:bg-slate-50 disabled:text-slate-500"
          required={required}
        >
          <option value="">{placeholder || "Select an option"}</option>
          {options.map((option) => ( // Changed key to option.value for stability
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-slate-900 h-24 resize-none transition-all duration-200 disabled:bg-slate-50 disabled:text-slate-500"
          required={required}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-slate-900 transition-all duration-200 disabled:bg-slate-50 disabled:text-slate-500"
          required={required}
        />
      )}
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
};

interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
}

const ProgressBar: FC<ProgressBarProps> = ({ currentStep, totalSteps }) => {
  return (
    <div className="w-full mb-8">
      <div className="flex justify-between text-xs text-slate-500 mb-2">
        <span>Step {currentStep} of {totalSteps}</span>
        <span>{Math.round((currentStep / totalSteps) * 100)}%</span>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-2">
        <div
          className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-2 rounded-full transition-all duration-300"
          style={{ width: `${(currentStep / totalSteps) * 100}%` }}
        />
      </div>
    </div>
  );
};

interface FormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  occupation: string;
  experience: string;
  role: string;
  goals: string;
  interests: string[];
}

type ErrorsType = Partial<Record<keyof FormData, string>> & { general?: string };

// Custom user type for your app state, distinct from FirebaseUser
interface AppUser {
  uid: string;
  email: string | null;
  displayName: string;
}

interface ProfileData {
  email: string;
  firstName: string;
  lastName: string;
  occupation: string;
  experience: string;
  role: string;
  goals: string;
  interests: string[];
  createdAt: string;
  updatedAt: string;
  projects: unknown[]; // You might want to define a Project[] type here
}


const AuthForm: FC = () => {
  const router = useRouter();

  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [errors, setErrors] = useState<ErrorsType>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<AppUser | null>(null);

  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    occupation: '',
    experience: '',
    role: '',
    goals: '',
    interests: [],
  });

  const occupations: OptionType[] = [
    { value: 'developer', label: 'Software Developer' },
    { value: 'designer', label: 'Designer' },
    { value: 'product_manager', label: 'Product Manager' },
    { value: 'entrepreneur', label: 'Entrepreneur' },
    { value: 'student', label: 'Student' },
    { value: 'researcher', label: 'Researcher' },
    { value: 'consultant', label: 'Consultant' },
    { value: 'freelancer', label: 'Freelancer' },
    { value: 'other', label: 'Other' }
  ];

  const experienceLevels: OptionType[] = [
    { value: 'beginner', label: 'Beginner (0-1 years)' },
    { value: 'intermediate', label: 'Intermediate (2-4 years)' },
    { value: 'experienced', label: 'Experienced (5-8 years)' },
    { value: 'expert', label: 'Expert (9+ years)' }
  ];

  const roles: OptionType[] = [
    { value: 'individual_contributor', label: 'Individual Contributor' },
    { value: 'team_lead', label: 'Team Lead' },
    { value: 'manager', label: 'Manager' },
    { value: 'director', label: 'Director' },
    { value: 'founder', label: 'Founder/Co-founder' },
    { value: 'consultant', label: 'Consultant' }
  ];

  const interestOptions: string[] = [
    'Web Development', 'Mobile Apps', 'AI/ML', 'Blockchain', 'IoT',
    'E-commerce', 'SaaS', 'Gaming', 'EdTech', 'FinTech',
    'HealthTech', 'Social Media', 'Productivity Tools', 'Developer Tools'
  ];

  const handleInputChange = (
    field: keyof Omit<FormData, 'interests'>, // interests is handled by handleInterestToggle
    value: string
  ): void => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined // Clear specific field error
      }));
    }
  };

  const handleInterestToggle = (interest: string): void => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const validateStep = (step: number): boolean => {
    const newErrors: ErrorsType = {};

    if (step === 1) {
      if (!formData.email) newErrors.email = 'Email is required';
      // Add email format validation if desired
      if (!formData.password) newErrors.password = 'Password is required';
      if (formData.password && formData.password.length < 6) {
        newErrors.password = 'Password must be at least 6 characters';
      }
      if (!isLogin && !formData.confirmPassword) {
        newErrors.confirmPassword = 'Confirm password is required';
      }
      if (!isLogin && formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
    }

    if (step === 2) {
      if (!formData.firstName) newErrors.firstName = 'First name is required';
      if (!formData.lastName) newErrors.lastName = 'Last name is required';
      if (!formData.occupation) newErrors.occupation = 'Occupation is required';
    }

    if (step === 3) {
      if (!formData.experience) newErrors.experience = 'Experience level is required';
      if (!formData.role) newErrors.role = 'Role is required';
    }
    // Step 4 fields are optional, so no validation here unless specified

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFirebaseSignIn = async (): Promise<void> => {
    try {
      setLoading(true);
      setErrors({});

      const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
      const firebaseUser: FirebaseUser = userCredential.user;

      const appUser: AppUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName || formData.firstName || '', // Use form first name if displayName is null
      };
      setUser(appUser);
      setIsAuthenticated(true);

      setLoading(false);
      router.push('/dashboard');

    } catch (e: unknown) {
      setLoading(false);
      const error = e as AuthError; // Type assertion for Firebase Auth errors
      console.error('Sign in error:', error);

      if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') { // invalid-credential covers both user-not-found and wrong-password in newer SDKs
        setErrors({ email: 'Invalid email or password.' });
      } else if (error.code === 'auth/wrong-password') { // Still handle for older SDK or specific cases
        setErrors({ password: 'Incorrect password.' });
      } else if (error.code === 'auth/invalid-email') {
        setErrors({ email: 'Invalid email address format.' });
      } else {
        setErrors({ general: 'Sign in failed. Please try again.' });
      }
    }
  };

  const handleFirebaseSignUp = async (): Promise<void> => {
    try {
      setLoading(true);
      setErrors({});

      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const firebaseUser: FirebaseUser = userCredential.user;
      
      const appUser: AppUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: formData.firstName || '', // Set initial displayName from form if available
      };
      setUser(appUser); // Set AppUser derived from FirebaseUser
      setIsAuthenticated(true); // Mark as authenticated to proceed to profile steps

      setLoading(false);
      // Automatically proceed to the next step (profile setup)
      nextStep(); 
    } catch (e: unknown) {
      setLoading(false);
      const error = e as AuthError;
      console.error('Sign up error:', error);

      if (error.code === 'auth/email-already-in-use') {
        setErrors({ email: 'An account already exists with this email.' });
      } else if (error.code === 'auth/weak-password') {
        setErrors({ password: 'Password is too weak (must be at least 6 characters).' });
      } else if (error.code === 'auth/invalid-email') {
        setErrors({ email: 'Invalid email address format.' });
      } else {
        setErrors({ general: 'Account creation failed. Please try again.' });
      }
    }
  };


  const saveUserProfile = async (): Promise<void> => {
    if (!user) {
      console.error("User not authenticated for saving profile.");
      setErrors({ general: 'Authentication error. Cannot save profile.' });
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setErrors({});

      const profileData: ProfileData = {
        email: formData.email, // Or user.email if preferred after auth
        firstName: formData.firstName,
        lastName: formData.lastName,
        occupation: formData.occupation,
        experience: formData.experience,
        role: formData.role,
        goals: formData.goals,
        interests: formData.interests,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        projects: [] // Initialize with empty projects array
      };

      await setDoc(doc(db, 'users', user.uid), profileData, { merge: true });
      setLoading(false);
      router.push('/dashboard'); // Navigate to dashboard after profile completion
      
    } catch (e: unknown) {
      setLoading(false);
      const error = e as FirestoreError; // Type assertion for Firestore errors
      console.error('Profile save error:', error);
      setErrors({ general: 'Failed to save profile. Please try again.' });
    }
  };

  const nextStep = (): void => {
    // For signup, step 1 is auth. If auth is successful (isAuthenticated becomes true),
    // we want to move to step 2 (profile).
    // If currentStep is 1 and we are signing up, validateStep(1) is done in handleAuth.
    // If it passes, handleFirebaseSignUp sets isAuthenticated and calls nextStep.
    if (isLogin) return; // nextStep is not for login flow

    if (isAuthenticated && currentStep === 1) { // Just authenticated via sign up
        setCurrentStep(2);
    } else if (validateStep(currentStep)) { // For profile steps 2, 3
        if (currentStep < 4) { // Max 4 steps (1-auth, 2-name, 3-exp, 4-goals)
          setCurrentStep(prev => prev + 1);
        }
    }
  };

  const prevStep = (): void => {
    if (currentStep > 2) { // Can't go back from step 2 to step 1 (auth) this way
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleAuth = async (): Promise<void> => {
    if (!validateStep(1)) return;

    if (isLogin) {
      await handleFirebaseSignIn();
    } else {
      await handleFirebaseSignUp();
      // nextStep() is called within handleFirebaseSignUp upon success
    }
  };

  const handleProfileSubmit = async (): Promise<void> => {
    // Validate current step's data (e.g. step 4) before saving
    if (validateStep(currentStep)) { 
      await saveUserProfile();
    }
  };

  const renderStep = (): JSX.Element | null => {
    // If it's login mode OR (it's signup mode AND user is not yet authenticated AND current step is 1 for auth)
    if (isLogin || (!isAuthenticated && currentStep === 1)) {
      return (
        <div className="space-y-4">
          {errors.general && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm">{errors.general}</p>
            </div>
          )}
          <FormField
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            placeholder={isLogin ? "Enter your email" : "Enter your email"}
            required
            error={errors.email}
            disabled={loading}
          />
          <FormField
            label="Password"
            type="password"
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            placeholder={isLogin ? "Enter your password" : "Create a password (min 6 characters)"}
            required
            error={errors.password}
            disabled={loading}
          />
          {!isLogin && (
            <FormField
              label="Confirm Password"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              placeholder="Confirm your password"
              required
              error={errors.confirmPassword}
              disabled={loading}
            />
          )}
        </div>
      );
    }

    // Profile setup steps (currentStep 2, 3, 4) after successful signup & authentication
    switch (currentStep) {
      case 2:
        return (
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg mb-4">
              <p className="text-emerald-700 text-sm">
                🎉 Account created successfully! Let's set up your profile.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                label="First Name"
                value={formData.firstName}
                onChange={(e) => handleInputChange('firstName', e.target.value)}
                placeholder="John"
                required
                error={errors.firstName}
                disabled={loading}
              />
              <FormField
                label="Last Name"
                value={formData.lastName}
                onChange={(e) => handleInputChange('lastName', e.target.value)}
                placeholder="Doe"
                required
                error={errors.lastName}
                disabled={loading}
              />
            </div>
            <FormField
              label="Occupation"
              type="select"
              value={formData.occupation}
              onChange={(e) => handleInputChange('occupation', e.target.value)}
              placeholder="Select your occupation"
              options={occupations}
              required
              error={errors.occupation}
              disabled={loading}
            />
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <FormField
              label="Experience Level"
              type="select"
              value={formData.experience}
              onChange={(e) => handleInputChange('experience', e.target.value)}
              placeholder="Select your experience level"
              options={experienceLevels}
              required
              error={errors.experience}
              disabled={loading}
            />
            <FormField
              label="Current Role"
              type="select"
              value={formData.role}
              onChange={(e) => handleInputChange('role', e.target.value)}
              placeholder="Select your role"
              options={roles}
              required
              error={errors.role}
              disabled={loading}
            />
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <FormField
              label="What are your goals with BuildFlow?"
              type="textarea"
              value={formData.goals}
              onChange={(e) => handleInputChange('goals', e.target.value)}
              placeholder="e.g., Build my first SaaS product, create a portfolio of projects, learn new technologies..."
              disabled={loading}
              error={errors.goals} // Added error display for goals if any validation is added later
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">
                Areas of Interest (select multiple)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {interestOptions.map((interest) => ( // Changed key to interest
                  <button
                    key={interest}
                    type="button" // Explicitly type button to prevent form submission
                    onClick={() => !loading && handleInterestToggle(interest)}
                    disabled={loading}
                    className={`px-3 py-2 text-sm rounded-lg border transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                      formData.interests.includes(interest)
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const getStepTitle = (): string => {
    if (isLogin) return 'Welcome Back!';
    // For signup flow:
    if (!isAuthenticated && currentStep === 1) return 'Create Your Account'; // Auth step
    // Profile steps after authentication:
    switch (currentStep) {
      case 2: return 'Tell Us About Yourself';
      case 3: return 'Your Professional Background';
      case 4: return 'Customize Your Experience';
      default: return 'Account Setup'; // Fallback for authenticated state but unknown step
    }
  };

  const getStepSubtitle = (): string => {
    if (isLogin) return 'Sign in to continue building amazing products';
    if (!isAuthenticated && currentStep === 1) return "Let's get you started on your building journey";
    
    switch (currentStep) {
      case 2: return 'Help us personalize your BuildFlow experience';
      case 3: return 'This helps us recommend relevant project ideas';
      case 4: return "Almost done! Let's tailor BuildFlow to your interests";
      default: return 'Please complete your profile.';
    }
  };

  const totalProfileSteps = 3; // Number of steps after initial auth for signup (name, experience, goals)
  const currentProfileStep = currentStep - 1; // Adjust currentStep for progress bar (step 2 is 1st profile step)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-emerald-500 mr-2" />
              <h1 className="text-2xl font-bold text-slate-800">BuildFlow</h1>
            </div>
            <h2 className="text-xl font-semibold text-slate-800 mb-2">
              {getStepTitle()}
            </h2>
            <p className="text-slate-600 text-sm">
              {getStepSubtitle()}
            </p>
          </div>

          {!isLogin && isAuthenticated && currentStep > 1 && ( // Show progress bar only for profile steps during signup
            <ProgressBar currentStep={currentProfileStep} totalSteps={totalProfileSteps} />
          )}

          <form onSubmit={(e) => e.preventDefault()}> {/* Added form tag to prevent default browser submissions potentially */}
            {renderStep()}

            <div className="mt-8 space-y-4">
              {isLogin || (!isAuthenticated && currentStep === 1) ? ( // Auth buttons
                <button
                  type="button" // Use type="button" for buttons not submitting a form directly
                  onClick={handleAuth}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white py-3 rounded-lg font-medium hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 flex items-center justify-center shadow-lg shadow-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <UserIcon className="w-4 h-4 mr-2" /> // Changed User to UserIcon
                  )}
                  {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
                </button>
              ) : ( // Profile step navigation buttons
                <div className="flex space-x-3">
                  {currentStep > 2 && ( // Show "Back" button from step 3 onwards (step 2 is the first profile page)
                    <button
                      type="button"
                      onClick={prevStep}
                      disabled={loading}
                      className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-lg font-medium hover:bg-slate-200 transition-all duration-200 flex items-center justify-center border border-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Back
                    </button>
                  )}
                  {currentStep < 4 ? ( // "Next" button for profile steps 2 and 3
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={loading}
                      className="flex-1 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white py-3 rounded-lg font-medium hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 flex items-center justify-center shadow-lg shadow-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </button>
                  ) : ( // "Complete Setup" button for the last profile step (step 4)
                    <button
                      type="button"
                      onClick={handleProfileSubmit}
                      disabled={loading}
                      className="flex-1 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white py-3 rounded-lg font-medium hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 flex items-center justify-center shadow-lg shadow-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 mr-2" />
                      )}
                      {loading ? 'Saving...' : 'Complete Setup'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </form>

          {/* Toggle between login/signup, hidden after successful signup authentication */}
          {(!isAuthenticated || isLogin) && ( 
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setCurrentStep(1); // Reset to step 1 on toggle
                  setErrors({}); // Clear errors on toggle
                  setFormData(prev => ({ // Optionally reset relevant parts of form data
                    ...prev, 
                    password: '', 
                    confirmPassword: '',
                    // Keep email if user might be toggling back and forth
                  }));
                }}
                disabled={loading}
                className="text-emerald-600 hover:text-emerald-700 text-sm font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthForm;