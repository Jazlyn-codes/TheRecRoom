# Changelog

All notable changes to TheRecRoom are listed here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- After signing up, you get an email to verify your address, and a page telling you to check your inbox.
- An eye button in password fields lets you see what you typed. On signup, it reveals both password fields so you can compare them.

### Changed
- Log in with your email and password. Usernames are now display names only and can't be used to log in.
- Passwords must be at least 8 characters.
- Usernames are unique regardless of capitals: if "Alice" is taken, so is "alice".
- Error messages are clearer and no longer show technical details.

### Fixed
- If signup fails partway through, you're no longer left with a half-created account that blocks your email.
- The signup button can't be pressed twice while your account is being created.

### Security
- Other people can no longer see your email address or profile.
- Two people can no longer end up with the same username, even if they sign up at the same moment.
