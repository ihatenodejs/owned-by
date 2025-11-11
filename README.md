# owned-by

A landing page to display a (sub)domains owners' information.

## How to self host

### 1. Install Docker

```bash
curl -fsSL https://get.docker.com -o install-docker.sh # download docker install script
cat install-docker.sh # verify the contents if you desire
sudo sh install-docker.sh # install docker
```

### 2. Configure

Now, you can edit `src/config.ts` to your liking.

### 3. Run

Now, you can use the default docker compose file to run `owned-by`. Configure it to your liking as well.

```bash
cp examples/docker-compose.yml docker-compose.yml # copy example
vim docker-compose.yml # configure
docker compose up -d # run
```

## Development instructions

### 1. Install Bun (`npm` but faster!)

#### Windows

```bash
powershell -c "irm bun.sh/install.ps1 | iex"
```

#### Linux & macOS

```bash
curl -fsSL https://bun.sh/install | bash
```

### 2. Install deps

```bash
bun install
```

### 3. Configure

Now, you can edit `src/config.ts` to your liking.

```bash
vim src/config.ts
```

### 4. Run dev server

```bash
bun dev
```

You will now have a server started on port 3000. Simply go to `http://localhost:3000` in your browser, and your dev server will build the pages as you make requests.
