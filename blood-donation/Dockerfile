# Production container for the Spring Boot backend.
#
# Railway/Docker build context MUST be the blood-donation directory
# (Railway: Root Directory = blood-donation, Dockerfile Path = Dockerfile).
# That keeps frontend files and local credentials out of the image.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml ./
# Warm the dependency cache first so source changes rebuild quickly.
RUN mvn -B -q dependency:go-offline
COPY src/ src/
# The pom defaults its build directory to a temp path for OneDrive-hosted
# development; force the standard target/ location inside the image.
RUN mvn -B -q -DskipTests -Dbloodbridge.build.dir=/workspace/target package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /workspace/target/*.jar app.jar
EXPOSE 8080
# application.properties maps server.port from Railway's PORT variable.
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
