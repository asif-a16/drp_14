FROM openjdk:17-jdk-slim

ENV ANDROID_SDK_ROOT /opt/android-sdk
ENV PATH ${PATH}:${ANDROID_SDK_ROOT}/cmdline-tools/latest/bin:${ANDROID_SDK_ROOT}/platform-tools:${ANDROID_SDK_ROOT}/emulator

# Install required packages for Android SDK and node/npm
RUN apt-get update && apt-get install -y \
    curl \
    unzip \
    git \
    wget \
    ruby \
    ruby-dev \
    build-essential \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Node.js (LTS) and npm via NodeSource
RUN curl -fsSL https://deb.nodesource.com/setup_18.x | bash - \
    && apt-get install -y nodejs

# Install Expo CLI and Firebase CLI globally
RUN npm install -g expo-cli firebase-tools

# Install Fastlane (Ruby gem)
RUN gem install fastlane -NV

# Install Android SDK command line tools
RUN mkdir -p ${ANDROID_SDK_ROOT}/cmdline-tools
RUN curl -o sdk-tools.zip https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip \
    && unzip sdk-tools.zip -d ${ANDROID_SDK_ROOT}/cmdline-tools \
    && rm sdk-tools.zip
RUN mv ${ANDROID_SDK_ROOT}/cmdline-tools/cmdline-tools ${ANDROID_SDK_ROOT}/cmdline-tools/latest

# Accept licenses and install SDK packages
RUN yes | sdkmanager --sdk_root=${ANDROID_SDK_ROOT} --licenses
RUN sdkmanager --sdk_root=${ANDROID_SDK_ROOT} "platform-tools" "platforms;android-33" "build-tools;33.0.2"

# Set working directory and default command
WORKDIR /app
CMD [ "bash" ]

# docker build -t cy4shot/expo-fastlane:latest . && docker push cy4shot/expo-fastlane:latest