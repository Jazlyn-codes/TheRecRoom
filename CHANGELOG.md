# Changelog

All notable changes to TheRecRoom are listed here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- After signing up, you get an email to verify your address, and a page telling you to check your inbox.
- You need to verify your email before using the app. The verify page lets you re-check, resend the email, or log out.
- A home page that greets you by username, with a Log out button.
- Forgot your password? Request a reset link from the login page. The email you already typed is filled in for you.
- An eye button in password fields lets you see what you typed. On signup, it reveals both password fields so you can compare them.

### Changed
- Log in with your email and password. Usernames are now display names only and can't be used to log in.
- Passwords must be at least 8 characters.
- Usernames are unique regardless of capitals: if "Alice" is taken, so is "alice".
- Error messages are clearer and no longer show technical details.

### Fixed
- "Remember me" now works. Untick it on a shared computer and you're signed out when you close the tab.
- If signup fails partway through, you're no longer left with a half-created account that blocks your email.
- The signup button can't be pressed twice while your account is being created.

### Security
- The forgot-password page doesn't reveal whether an email has an account.
- Only signed-in, verified users can open the app's private pages.
- Other people can no longer see your email address or profile.
- Two people can no longer end up with the same username, even if they sign up at the same moment.
