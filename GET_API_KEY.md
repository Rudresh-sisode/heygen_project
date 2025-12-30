# How to Get Your LiveAvatar API Key

## Step-by-Step Guide

### 1. Log into LiveAvatar
- Go to: https://app.liveavatar.com
- Log in with your account

### 2. Navigate to Developers Section
- In the left sidebar, click on **"Developers"**
- This is where you'll find your API keys

### 3. Get Your API Key
- You should see your API key in the Developers section
- Copy the API key

### 4. Get Your Avatar ID
Since you're using a **preset avatar**, you need to find its ID:

**Option A: From the Avatar List**
- Go to "Avatars" in the left sidebar
- Click on the preset avatar you want to use
- The avatar ID should be visible in the URL or avatar details

**Option B: Use the API**
- Once you have a valid API key, you can list avatars using:
  ```bash
  curl -X GET "https://api.liveavatar.com/v1/avatars" \
    -H "X-API-KEY: your_api_key"
  ```

### 5. Update Your .env.local File

Create or update `.env.local` in your project root:

```env
OPENAI_API_KEY=your_openai_api_key_here
HEYGEN_API_KEY=your_liveavatar_api_key_here
HEYGEN_AVATAR_ID=your_preset_avatar_id_here
```

### 6. Restart Your Development Server

After updating the `.env.local` file:
```bash
# Stop the server (Ctrl+C)
# Then restart
npm run dev
```

## Testing Your API Key

Once you've set up your API key, test it:

```bash
# Test getting avatar details
curl http://localhost:3000/api/heygen/avatar?avatar_id=YOUR_AVATAR_ID
```

If you get a successful response, your API key is working!

## Common Issues

### "Invalid API key" Error
- Make sure you copied the **entire** API key (no spaces)
- Ensure the API key is in `.env.local` (not `.env`)
- Restart your dev server after updating `.env.local`
- Verify you're using a **LiveAvatar API key**, not an old HeyGen key

### "Avatar not found" Error
- Double-check your avatar ID
- Make sure the avatar ID matches a preset avatar you have access to
- Try listing all avatars to see available IDs

## Free Tier

You mentioned "Free 10 credits left" - the free tier should work for testing. Make sure:
- Your account is active
- You have credits remaining
- The API key is from the same account

