# Changelog

All notable changes to TheRecRoom are listed here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- After signing up, you get an email to verify your address, and a page telling you to check your inbox.
- You need to verify your email before using the app. The verify page lets you re-check, resend the email, or log out.
- See upcoming games, soonest first, with the time, host and spots left. The list updates by itself.
- Post a game: pick an activity, or choose Other and name your own.
- Open a game to see who's going, and join or leave.
- Hosts can edit or cancel their game before it starts. If nobody else joined, a cancelled game can be removed from the list right away.
- Games stay listed for an hour after they start, so you can come by and watch.
- A tab bar at the bottom for Games, New game and Profile. Log out is on your Profile.
- Forgot your password? Request a reset link from the login page. The email you already typed is filled in for you.
- An eye button in password fields lets you see what you typed. On signup, it reveals both password fields so you can compare them.

### Changed
- A new orange look across the whole app.
- Pick an activity by tapping its picture, and see how full a game is at a glance with dots that fill in as people join.
- Small animations when you tap, join, or a new game appears. They're off if your device is set to reduce motion.
- Log in with your email and password. Usernames are now display names only and can't be used to log in.
- Passwords must be at least 8 characters.
- Usernames are unique regardless of capitals: if "Alice" is taken, so is "alice".
- Error messages are clearer and no longer show technical details.

### Fixed
- After verifying your email, refreshing the page no longer shows "You don't have permission" in Games.
- The verify page moves you on by itself when you come back after clicking the link, and says clearly if your email isn't verified yet.
- "Remember me" now works. Untick it on a shared computer and you're signed out when you close the tab.
- If signup fails partway through, you're no longer left with a half-created account that blocks your email.
- The signup button can't be pressed twice while your account is being created.

### Security
- The forgot-password page doesn't reveal whether an email has an account.
- Only signed-in, verified users can open the app's private pages.
- Other people can no longer see your email address or profile.
- Two people can no longer end up with the same username, even if they sign up at the same moment.
