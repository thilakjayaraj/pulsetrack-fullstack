# Stage 1: Build the executable Spring Boot JAR using Maven Wrapper
# Matches <java.version>17</java.version> in backend/pom.xml for zero version mismatch.
FROM eclipse-temurin:17-jdk-alpine AS builder
WORKDIR /build

# Copy Maven wrapper and pom.xml first to leverage Docker layer caching for dependencies
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw && ./mvnw -B dependency:go-offline

# Copy source code and build the JAR (unit tests run separately in CI / Unit 8)
COPY src src
RUN ./mvnw -B package -DskipTests

# Stage 2: Minimal runtime image with non-root user
FROM eclipse-temurin:17-jre-alpine AS runtime
WORKDIR /app

# Run as a dedicated non-root user for container security
RUN addgroup -S spring && adduser -S spring -G spring

COPY --from=builder /build/target/*.jar app.jar
RUN chown spring:spring app.jar

USER spring:spring

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
