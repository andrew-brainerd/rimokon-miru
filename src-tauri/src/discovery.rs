use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::time::Duration;

use futures_util::{stream, StreamExt};
use serde::Serialize;
use tokio::{net::TcpStream, time::timeout};

use crate::roku::{self, ECP_PORT};

// Finds Rokus by trying the ECP port on every address of the local network. SSDP would need Apple's
// multicast entitlement on iOS; plain connections need only the Local Network permission.

const PROBE_TIMEOUT: Duration = Duration::from_millis(700);
// iOS allows a process 256 open files
const MAX_PROBES: usize = 128;
// Widest network scanned in full (/22, 1022 hosts); on anything larger, only the /22 around this device.
const MIN_PREFIX: u32 = 22;
// VPN, cellular and peer-to-peer interfaces
const SKIPPED_INTERFACES: [&str; 7] = ["utun", "ipsec", "pdp_ip", "awdl", "llw", "bridge", "ap"];

#[derive(Debug, Serialize)]
pub struct FoundRoku {
    pub ip: String,
    pub name: String,
    pub model: String,
}

fn hosts(ip: Ipv4Addr, netmask: Ipv4Addr) -> Vec<Ipv4Addr> {
    let prefix = u32::from(netmask).leading_ones().max(MIN_PREFIX);
    if prefix > 30 {
        return Vec::new();
    }
    let mask = u32::MAX << (32 - prefix);
    let network = u32::from(ip) & mask;
    let broadcast = network | !mask;
    (network + 1..broadcast).map(Ipv4Addr::from).filter(|host| *host != ip).collect()
}

fn local_hosts() -> Result<Vec<Ipv4Addr>, String> {
    let interfaces = if_addrs::get_if_addrs().map_err(|e| e.to_string())?;
    let mut all: Vec<Ipv4Addr> = interfaces
        .iter()
        .filter(|i| !SKIPPED_INTERFACES.iter().any(|skipped| i.name.starts_with(skipped)))
        .filter_map(|i| match &i.addr {
            if_addrs::IfAddr::V4(v4) if v4.ip.is_private() => Some(hosts(v4.ip, v4.netmask)),
            _ => None,
        })
        .flatten()
        .collect();
    all.sort();
    all.dedup();
    Ok(all)
}

async fn probe(host: Ipv4Addr) -> Option<FoundRoku> {
    let addr = SocketAddr::new(IpAddr::V4(host), ECP_PORT);
    timeout(PROBE_TIMEOUT, TcpStream::connect(addr)).await.ok()?.ok()?;
    let ip = host.to_string();
    let info = roku::device_info(&ip).await.ok()?;
    // Something other than a Roku can listen on this port
    if info.model.is_empty() {
        return None;
    }
    Some(FoundRoku { ip, name: info.name, model: info.model })
}

pub async fn discover() -> Result<Vec<FoundRoku>, String> {
    let hosts = local_hosts()?;
    if hosts.is_empty() {
        return Err("Not connected to a local network".to_string());
    }
    let mut found: Vec<FoundRoku> = stream::iter(hosts)
        .map(probe)
        .buffer_unordered(MAX_PROBES)
        .filter_map(|roku| async move { roku })
        .collect()
        .await;
    found.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(found)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn v4(s: &str) -> Ipv4Addr {
        s.parse().unwrap()
    }

    #[test]
    fn lists_every_other_host_on_a_home_network() {
        let all = hosts(v4("192.168.1.20"), v4("255.255.255.0"));
        assert_eq!(all.len(), 253);
        assert_eq!(all.first(), Some(&v4("192.168.1.1")));
        assert_eq!(all.last(), Some(&v4("192.168.1.254")));
        assert!(!all.contains(&v4("192.168.1.20")));
    }

    #[test]
    fn covers_mesh_routers_that_use_a_22() {
        let all = hosts(v4("192.168.4.42"), v4("255.255.252.0"));
        assert_eq!(all.len(), 1021);
        assert!(all.contains(&v4("192.168.7.254")));
    }

    #[test]
    fn narrows_huge_networks_to_the_part_around_this_device() {
        let all = hosts(v4("10.20.30.40"), v4("255.0.0.0"));
        assert_eq!(all.len(), 1021);
        assert!(all.contains(&v4("10.20.28.1")));
    }

    #[test]
    fn has_nothing_to_scan_on_a_point_to_point_link() {
        assert!(hosts(v4("10.0.0.1"), v4("255.255.255.255")).is_empty());
    }

    // Needs a real network: cargo test -- --ignored --nocapture
    #[tokio::test]
    #[ignore]
    async fn finds_rokus_on_this_network() {
        println!("{:?}", discover().await);
    }
}
