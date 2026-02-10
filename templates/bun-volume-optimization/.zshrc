# Force TERM to support colors
export TERM=xterm-256color
export COLORTERM=truecolor
export FORCE_COLOR=1
export CLICOLOR=1
export CLICOLOR_FORCE=1
export HOME=/root

# Set terminal colors to match xterm theme
if [ "$TERM" = "xterm-256color" ] || [ "$TERM" = "xterm" ]; then
    # Background
    printf '\033]11;#151515\007'
    # Foreground
    printf '\033]10;#d1dde8\007'
    # Cursor
    printf '\033]12;#91c1ff\007'

    # ANSI colors (0-7)
    printf '\033]4;0;#1c2330\007'   # black
    printf '\033]4;1;#f07178\007'   # red
    printf '\033]4;2;#7fd962\007'   # green
    printf '\033]4;3;#e9d16c\007'   # yellow
    printf '\033]4;4;#82aaff\007'   # blue
    printf '\033]4;5;#c792ea\007'   # magenta
    printf '\033]4;6;#4fd6be\007'   # cyan
    printf '\033]4;7;#d1dde8\007'   # white

    # Bright colors (8-15)
    printf '\033]4;8;#546386\007'   # bright black
    printf '\033]4;9;#ff757f\007'   # bright red
    printf '\033]4;10;#a5f2a5\007'  # bright green
    printf '\033]4;11;#ffee99\007'  # bright yellow
    printf '\033]4;12;#9cc4ff\007'  # bright blue
    printf '\033]4;13;#e1acff\007'  # bright magenta
    printf '\033]4;14;#a2ddcf\007'  # bright cyan
    printf '\033]4;15;#ebf4f9\007'  # bright white
fi

# Path to your oh-my-zsh installation.
export ZSH="$HOME/.oh-my-zsh"

# Set name of the theme to load
ZSH_THEME="robbyrussell"

# Which plugins would you like to load?
plugins=(git)

# Disable auto-upgrade
DISABLE_AUTO_UPDATE=false
DISABLE_UPDATE_PROMPT=false

# Load Oh My Zsh
source $ZSH/oh-my-zsh.sh

# Sets default locale to en_US
export LANG=en_US.UTF-8

export NPM_CONFIG_CACHE=$HOME/.cache/npm
export YARN_CACHE_FOLDER=$HOME/.cache/yarn
export NPM_CONFIG_STORE_DIR=$HOME/.cache/pnpm

# Add npm global bin to PATH (for ttyd to work)
export PATH="/usr/local/share/npm-global/bin:$PATH"

# Aliases
alias ll='ls -alF'
alias la='ls -A'
alias l='ls -CF'

