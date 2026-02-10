#!/bin/bash

# Fix DNS resolution for localhost at runtime
# Use sudo to directly modify /etc/hosts
if ! grep -q "127.0.0.1.*localhost" /etc/hosts 2>/dev/null; then
    echo "Adding localhost entries to /etc/hosts..."
    # Remove immutable attribute if set
    sudo chattr -i /etc/hosts 2>/dev/null || true
    echo "127.0.0.1 localhost" | sudo tee -a /etc/hosts > /dev/null
    echo "::1 localhost" | sudo tee -a /etc/hosts > /dev/null
    # Restore immutable attribute
    sudo chattr +i /etc/hosts 2>/dev/null || true
fi

# Start sandbox-api in the background
/usr/local/bin/sandbox-api &

# Function to wait for port to be available
wait_for_port() {
    local port=$1
    local timeout=30
    local count=0

    echo "Waiting for port $port to be available..."

    while ! nc -z 127.0.0.1 $port; do
        sleep 1
        count=$((count + 1))
        if [ $count -gt $timeout ]; then
            echo "Timeout waiting for port $port"
            exit 1
        fi
    done

    echo "Port $port is now available"
}

# Wait for port 8080 to be available
wait_for_port 8080

wait
