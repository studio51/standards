# One image for every service; each Railway service runs the binary with its own subcommand.
# The Go version lives only in go.mod, so the build stage tracks the latest Go image.

FROM golang:alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY cmd cmd
COPY internal internal
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/app ./cmd/{{PROJECT_NAME}}

FROM alpine
RUN apk add --no-cache ca-certificates tzdata && adduser -D -H -u 10001 app
COPY --from=build /out/app /app
USER app
CMD ["/app"]
