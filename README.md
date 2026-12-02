# WeKan for Univention

- [WeKan Univention-specific Feature Requests and Bug Reports](https://github.com/wekan/univention/issues),
  for example about integrations to Univention and other Univention App Center apps
- [WeKan at Univention App Center](https://www.univention.com/products/univention-app-center/app-catalog/wekan/)
- [WeKan Commercial Support](https://wekan.fi)

## General info about Wekan

- [Wekan website](https://wekan.fi)
- [Wekan ChangeLog](https://github.com/wekan/wekan/blob/main/CHANGELOG.md)
- [Wekan documentation](https://wekan.fi/docs/)
- [General Wekan Feature Requests and Bug Reports](https://github.com/wekan/wekan/issues)

## App Center installation and upgrade

The new `component/compose` uses two services: WeKan and FerretDB SQLite.
`component/preinst` automatically backs up and migrates a 6.09 installation during
the UCS App Center upgrade, moving attachments and avatars to filesystem storage.
The versioned WeKan image contains the migration helper. Register the prepared
hooks and Compose file together. Compose checks for the migration marker and
starts the Node entrypoint included in the shell-free WeKan image.
A real UCS upgrade still needs acceptance testing.

See [migration helper](component/migration/README.md) and the
[remaining maintainer steps](https://github.com/wekan/wekan/blob/main/docs/Design/Autoupdate/UCS.md).

Also see WeKan maintainer testing steps below at this readme, before granting approval.

## Repair legacy MongoDB

https://github.com/wekan/wekan/wiki/Repair-MongoDB

## About this repo

This repo contains Univention specific Wekan release files.

## Directory structure of this repo
```
├── component
│   ├── all
│   │   ├── Packages
│   │   ├── Packages.bz2
│   │   ├── Packages.gz
│   │   ├── Release
│   │   └── Release.gpg
│   ├── amd64
│   │   ├── Packages
│   │   ├── Packages.bz2
│   │   ├── Packages.gz
│   │   ├── Release
│   │   └── Release.gpg
│   ├── compose
│   ├── i386
│   │   ├── Packages
│   │   ├── Packages.bz2
│   │   ├── Packages.gz
│   │   ├── Release
│   │   └── Release.gpg
│   ├── inst
│   ├── README_APPLIANCE_DE
│   ├── README_APPLIANCE_EN
│   ├── README_DE
│   ├── README_EN
│   ├── test
│   └── uinst
├── LICENSE
├── meta
│   ├── appliance_bootsplash_logo.svg
│   ├── appliance_logo.svg
│   ├── appliance_portal_logo.svg
│   ├── appliance_umc_header_logo.svg
│   ├── appliance_welcome_screen_logo.svg
│   ├── logo_detail_page.svg
│   ├── logo.svg
│   ├── thumbnail_1.png
│   ├── thumbnail_2.png
│   ├── thumbnail_3.png
│   ├── wekan_20190520122559.ini
│   └── wekan.meta
└── README.md
```

## For WeKan maintainer: How to test before granting approval

This WeKan GitHub workflow releases WeKan and FerretDB amd64 docker containers to UCS App Center:

https://github.com/wekan/wekan/actions/workflows/ucs.yml

After that, test locally with VirtualBox UCS VM.

**You can—and should—perform your own testing before granting approval.**
“Approve for release” signifies your authorization for the app to be published.
Following this, Univention will run its own automated tests and provide a final approval before the actual release.

Their basic testing covers installation, uninstallation, and reinstallation,
as well as ensuring that the application does not interfere with UCS services.
**However, their standard tests do not verify specific WeKan features or the success of data migration.**
[Univention approval process](https://docs.software-univention.de/app-center/5.2/en/lifecycle.html#two-way-approval)

You can conduct your own testing as follows:

1. Set up a separate UCS virtual machine for testing and take a snapshot.
2. To test the update, first install WeKan 6.09 and add some test data.
3. On the **test machine, logged in as the root user**, enable the Test App Center:
```sh
univention-install univention-appcenter-dev
univention-app dev-use-test-appcenter
univention-app update
```
4. Once the new version appears in the Test App Center, update WeKan using the **Upgrade** function within
the UCS web-based management interface. No formal approval for release is required for this step.
[Univention testing guide](https://docs.software-univention.de/app-center/5.2/en/lifecycle.html#testing)

For this update, I would specifically recommend verifying the MongoDB → FerretDB migration, ensuring that
boards and attachments remain intact, checking LDAP login functionality, and confirming that the application
works correctly after a restart. You should also test a clean installation.
