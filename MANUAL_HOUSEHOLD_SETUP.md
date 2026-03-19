# Manual Household Setup Guide

## Quick Setup for Testing with Alex and Nicol

Since you're having issues with no household for testing, follow these steps to manually create a test household with Alex and Nicol as members.

### Prerequisites
- Frontend running on http://localhost:4200
- Conectividad a la API externa

---

## Step 1: Create Main Test Account

1. **Open the application**: Go to http://localhost:4200
2. **Navigate to Signup**: Click "Sign Up" or go to the signup page
3. **Fill in the form**:
   - **Name**: Test User
   - **Email**: test@example.com
   - **Password**: password123
   - **Confirm Password**: password123
4. **Create household**: 
   - **Household Name**: Test Household
   - **Description**: A test household with Alex and Nicol
5. **Click "Create Account"**

✅ **Result**: You should now be logged in with a new household created.

---

## Step 2: Get the Invite Code

1. **Go to Settings**: Click on your profile/settings (usually in the top right)
2. **Navigate to Household tab**: Look for "Household" or "Members" section
3. **Find the invite code**: Look for "Invite Code" - it should be a string like "ABC123DEF"
4. **Copy the invite code**: You'll need this for the next steps

📋 **Note**: Keep this invite code handy - you'll use it twice (for Alex and Nicol)

---

## Step 3: Create Alex's Account

1. **Open a new incognito/private browser window**
2. **Go to**: http://localhost:4200
3. **Navigate to Signup**
4. **Fill in the form**:
   - **Name**: Alex
   - **Email**: alex@example.com
   - **Password**: password123
   - **Confirm Password**: password123
5. **Join existing household**:
   - **Toggle to "Join Existing Household"** (if available)
   - **Enter the invite code** you copied from Step 2
6. **Click "Join Household"**

✅ **Result**: Alex should now be part of your test household.

---

## Step 4: Create Nicol's Account

1. **Open another new incognito/private browser window**
2. **Go to**: http://localhost:4200
3. **Navigate to Signup**
4. **Fill in the form**:
   - **Name**: Nicol
   - **Email**: nicol@example.com
   - **Password**: password123
   - **Confirm Password**: password123
5. **Join existing household**:
   - **Toggle to "Join Existing Household"** (if available)
   - **Enter the same invite code** from Step 2
6. **Click "Join Household"**

✅ **Result**: Nicol should now be part of your test household.

---

## Step 5: Verify the Setup

1. **Go back to your main browser window** (logged in as Test User)
2. **Navigate to Settings → Household/Members**
3. **Check the members list**: You should see:
   - Test User (Owner)
   - Alex (Member)
   - Nicol (Member)

🎉 **Success!** You now have a test household with 3 members.

---

## Test Credentials Summary

After setup, you can use these credentials for testing:

| Name | Email | Password | Role |
|------|-------|----------|------|
| Test User | test@example.com | password123 | Owner |
| Alex | alex@example.com | password123 | Member |
| Nicol | nicol@example.com | password123 | Member |

---

## Troubleshooting

### If signup fails:
- Check that frontend is running and la API externa está disponible
- Ensure the email addresses aren't already in use
- Try different email addresses if needed

### If invite code doesn't work:
- Make sure you copied the full invite code
- Check that the household owner is logged in
- Try regenerating the invite code from Settings

**Need help?** The household setup should now be complete and ready for testing!
