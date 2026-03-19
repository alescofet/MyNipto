# Household Setup Guide

This guide will help you create a test household with Alex and Nicol as members.

## Step 1: Access the Application

1. Open your browser and go to: http://localhost:4200
2. If you're not logged in, use these test credentials:
   - **Email**: test@example.com
   - **Password**: password123

## Step 2: Create a New Household (if needed)

If you don't have a household yet:

1. Go to the **Signup** page
2. Fill in the form:
   - **Name**: Test User
   - **Email**: test@example.com
   - **Password**: password123
   - **Confirm Password**: password123
   - (Optional) **Household Name**
3. Click "Sign Up"

La API externa crea automáticamente un household por defecto para el nuevo usuario (owner). Si prefieres unirte a un household existente durante signup, proporciona el invite code.

## Step 3: Get the Invite Code

1. Navigate to **Settings** (gear icon in the navigation)
2. Go to the **Household** tab
3. Copy the **Invite Code** (you'll see it displayed in the household section)

## Step 4: Add Alex as a Member

1. Open a new incognito/private browser window
2. Go to: http://localhost:4200/signup
3. Fill in Alex's information:
   - **Name**: Alex
   - **Email**: alex@example.com
   - **Password**: password123
   - **Confirm Password**: password123
4. Toggle "Join Existing Household" to ON
5. Enter the **Invite Code** you copied in Step 3
6. Click "Sign Up"

## Step 5: Add Nicol as a Member

1. Open another new incognito/private browser window
2. Go to: http://localhost:4200/signup
3. Fill in Nicol's information:
   - **Name**: Nicol
   - **Email**: nicol@example.com
   - **Password**: password123
   - **Confirm Password**: password123
4. Toggle "Join Existing Household" to ON
5. Enter the same **Invite Code** from Step 3
6. Click "Sign Up"

## Step 6: Verify the Setup

1. Go back to your original browser window (logged in as the main user)
2. Navigate to **Settings** → **Members** tab
3. You should see:
   - **Test User** (Owner)
   - **Alex** (Member)
   - **Nicol** (Member)

## Alternative: Quick Test Accounts

If the above accounts already exist, you can use these credentials to log in:

- **Main User**: test@example.com / password123
- **Alex**: alex@example.com / password123
- **Nicol**: nicol@example.com / password123

## Troubleshooting

- If you get "email already exists" errors, the accounts are already created - just use the login credentials above
- If the invite code doesn't work, generate a new one from Settings → Household → "Generate New Code"
- Asegúrate de tener el frontend en http://localhost:4200 y conectividad a la API externa

## Testing Tasks

Once the household is set up, you can:
1. Create tasks and assign them to Alex or Nicol
2. Switch between user accounts to see different perspectives
3. Test the task management features with multiple users

---

**Note**: This setup creates a test environment with sample users. In production, users would receive invite links via email.
